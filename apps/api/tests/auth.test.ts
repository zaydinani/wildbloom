import bcrypt from 'bcryptjs';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/lib/prisma';
import { SESSION_COOKIE } from '../src/lib/session';
import { requireAuth, requireRole } from '../src/middleware/auth';
import { errorHandler } from '../src/middleware/errorHandler';

// No database in unit tests: users live in this map and Prisma is a stub reading it.
vi.mock('../src/lib/prisma', () => ({
  prisma: { user: { findUnique: vi.fn(), update: vi.fn() } },
}));

type TestUser = {
  id: string;
  email: string;
  name: string;
  role: 'OWNER' | 'STAFF';
  active: boolean;
  passwordHash: string;
  passwordChangedAt: Date | null;
};

const PASSWORD = 'correct horse battery';
const users = new Map<string, TestUser>();

const findUnique = vi.mocked(prisma.user.findUnique);
const update = vi.mocked(prisma.user.update);

const app = createApp(env);

/** A session cookie as the API would set it, without going through login (which is rate limited). */
function sessionCookie(userId: string, issuedAt = Math.floor(Date.now() / 1000)) {
  const token = jwt.sign({ iat: issuedAt }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: 60,
  });
  return `${SESSION_COOKIE}=${token}`;
}

const setCookieHeader = (response: request.Response) =>
  ([] as string[]).concat(response.headers['set-cookie'] ?? []).join('\n');

let passwordHash: string;

beforeAll(async () => {
  // Low cost: these tests check the logic, not bcrypt's speed.
  passwordHash = await bcrypt.hash(PASSWORD, 4);
});

beforeEach(() => {
  users.clear();
  for (const user of [
    { id: 'u-owner', email: 'owner@shop.test', name: 'Owner', role: 'OWNER' as const },
    { id: 'u-staff', email: 'staff@shop.test', name: 'Staff', role: 'STAFF' as const },
    { id: 'u-off', email: 'off@shop.test', name: 'Former', role: 'STAFF' as const },
  ]) {
    users.set(user.id, {
      ...user,
      active: user.id !== 'u-off',
      passwordHash,
      passwordChangedAt: null,
    });
  }
  findUnique.mockReset();
  findUnique.mockImplementation((async ({ where }: { where: { id?: string; email?: string } }) => {
    if (where.id) return users.get(where.id) ?? null;
    return [...users.values()].find((user) => user.email === where.email) ?? null;
  }) as never);
  update.mockReset();
  update.mockImplementation((async ({ where, data }: { where: { id: string }; data: object }) => {
    const user = users.get(where.id)!;
    Object.assign(user, data);
    return user;
  }) as never);
});

describe('POST /api/auth/login', () => {
  it('signs in with the right password and sets an httpOnly session cookie', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: '  Owner@Shop.test ', password: PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: 'u-owner', name: 'Owner', email: 'owner@shop.test', role: 'OWNER' },
    });
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    const cookie = setCookieHeader(response);
    expect(cookie).toMatch(new RegExp(`^${SESSION_COOKIE}=`));
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).toMatch(/Max-Age=604800/);
    // Tests run outside production: no Secure flag, so the cookie works on http://localhost.
    expect(cookie).not.toMatch(/Secure/);
  });

  it('gives the same answer for a wrong password, an unknown email and a disabled account', async () => {
    const attempts = [
      { email: 'owner@shop.test', password: 'wrong password' },
      { email: 'nobody@shop.test', password: PASSWORD },
      { email: 'off@shop.test', password: PASSWORD },
    ];
    for (const body of attempts) {
      const response = await request(app).post('/api/auth/login').send(body);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' },
      });
      expect(response.headers['set-cookie']).toBeUndefined();
    }
  });

  it('rejects a malformed body', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(response.body.error.details)).toEqual(
      expect.arrayContaining(['email', 'password']),
    );
  });
});

describe('GET /api/auth/me', () => {
  it('returns the signed-in user', async () => {
    const response = await request(app).get('/api/auth/me').set('Cookie', sessionCookie('u-staff'));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: 'u-staff', name: 'Staff', email: 'staff@shop.test', role: 'STAFF' },
    });
  });

  it('answers 401 without a cookie, with a forged token, or for a disabled user', async () => {
    const forged = jwt.sign({}, 'some-other-secret-that-is-long-enough!!', {
      subject: 'u-owner',
    });
    for (const cookie of [undefined, `${SESSION_COOKIE}=${forged}`, sessionCookie('u-off')]) {
      const call = request(app).get('/api/auth/me');
      const response = await (cookie ? call.set('Cookie', cookie) : call);
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('rejects a session issued before the password last changed', async () => {
    const now = Math.floor(Date.now() / 1000);
    users.get('u-staff')!.passwordChangedAt = new Date(now * 1000);
    const old = await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie('u-staff', now - 60));
    expect(old.status).toBe(401);
    const fresh = await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie('u-staff', now));
    expect(fresh.status).toBe(200);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the session cookie', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', sessionCookie('u-owner'));
    expect(response.status).toBe(204);
    const cookie = setCookieHeader(response);
    expect(cookie).toMatch(new RegExp(`^${SESSION_COOKIE}=;`));
    expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});

describe('POST /api/auth/change-password', () => {
  const newPassword = 'a brand new passphrase';

  it('refuses a wrong current password', async () => {
    const response = await request(app)
      .post('/api/auth/change-password')
      .set('Cookie', sessionCookie('u-owner'))
      .send({ currentPassword: 'not it', newPassword });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_CURRENT_PASSWORD');
    expect(update).not.toHaveBeenCalled();
  });

  it('stores a new hash and issues a fresh session', async () => {
    const response = await request(app)
      .post('/api/auth/change-password')
      .set('Cookie', sessionCookie('u-owner'))
      .send({ currentPassword: PASSWORD, newPassword });
    expect(response.status).toBe(204);
    const owner = users.get('u-owner')!;
    expect(await bcrypt.compare(newPassword, owner.passwordHash)).toBe(true);
    expect(owner.passwordChangedAt).toBeInstanceOf(Date);
    expect(setCookieHeader(response)).toMatch(new RegExp(`^${SESSION_COOKIE}=ey`));
  });

  it('requires a session', async () => {
    const response = await request(app)
      .post('/api/auth/change-password')
      .send({ currentPassword: PASSWORD, newPassword });
    expect(response.status).toBe(401);
  });
});

describe('requireRole', () => {
  // A stand-in for a future owner-only route, built from the real middleware.
  const ownerOnly = express()
    .use(cookieParser())
    .get('/owner-only', requireAuth, requireRole('OWNER'), (_request, response) => {
      response.json({ ok: true });
    })
    .use(errorHandler);

  it('blocks STAFF from an OWNER route', async () => {
    const response = await request(ownerOnly)
      .get('/owner-only')
      .set('Cookie', sessionCookie('u-staff'));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets the OWNER through', async () => {
    const response = await request(ownerOnly)
      .get('/owner-only')
      .set('Cookie', sessionCookie('u-owner'));
    expect(response.status).toBe(200);
  });
});

describe('login rate limit', () => {
  // Runs last: it uses up this test file's quota of password attempts.
  it('stops repeated attempts with 429', async () => {
    let status = 0;
    for (let attempt = 0; attempt < 11 && status !== 429; attempt += 1) {
      status = (
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'owner@shop.test', password: 'guess' })
      ).status;
    }
    expect(status).toBe(429);
  });
});

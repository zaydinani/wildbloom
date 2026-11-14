import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/lib/prisma';

// No database in unit tests: the client is replaced by a stub each test controls.
vi.mock('../src/lib/prisma', () => ({
  prisma: { $queryRaw: vi.fn(), $disconnect: vi.fn() },
}));

const queryRaw = vi.mocked(prisma.$queryRaw);
const app = createApp(env);

beforeEach(() => {
  queryRaw.mockReset();
  queryRaw.mockResolvedValue([{ '?column?': 1 }]);
});

describe('GET /api/health', () => {
  it('reports the API and database are up, with its uptime', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', database: 'connected' });
    expect(response.body.uptime).toBeTypeOf('number');
    expect(Date.parse(response.body.timestamp)).not.toBeNaN();
  });

  it('answers 503 when the database is unreachable', async () => {
    queryRaw.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 'degraded', database: 'unreachable' });
  });

  it('sends security headers', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('allows the storefront origin, with credentials', async () => {
    const response = await request(app).get('/api/health').set('Origin', env.WEB_ORIGIN);
    expect(response.headers['access-control-allow-origin']).toBe(env.WEB_ORIGIN);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not allow other origins', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(response.headers['access-control-allow-origin']).not.toBe('https://evil.example');
  });

  it('reports the rate limit', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['ratelimit-policy']).toBeDefined();
  });
});

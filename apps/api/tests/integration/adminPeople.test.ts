import type {
  AdminCustomerDetail,
  AdminCustomerList,
  AdminStats,
  AdminUser,
} from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';
import { getStats } from '../../src/services/adminStats.service';
import { changeOrderStatus } from '../../src/services/adminOrder.service';
import { updateUser } from '../../src/services/adminPeople.service';
import { placeOrder } from '../../src/services/order.service';
import { testEnv } from './testEnv';

const app = createApp(env);
let ownerCookie = '';
let staffCookie = '';
let ownerId = '';

async function login(email: string, password: string) {
  return request(app).post('/api/auth/login').send({ email, password });
}
async function cookieOf(email: string, password: string): Promise<string> {
  const response = await login(email, password);
  expect(response.status).toBe(200);
  return ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0]!.split(';')[0]!;
}

// Wednesday 10 March 2027, 10:00 in Tangier: far from the other files' order dates.
const NOW = new Date('2027-03-10T10:00:00+01:00');
const TAG = 'Gens Admin';

async function place(name: string, phone: string, quantity = 1) {
  const { order } = await placeOrder(
    {
      locale: 'fr',
      customer: { fullName: `${TAG} ${name}`, phone, email: `${name.toLowerCase()}@client.test` },
      delivery: {
        date: '2027-03-10',
        slotId: 'evening',
        recipientName: 'Destinataire',
        recipientPhone: '0612345678',
        address: '12 rue de la Liberté, Tanger',
        anonymous: false,
      },
      lines: [{ productId: 'p-011', size: 'classic', addOnIds: [], quantity }],
    },
    undefined,
    { now: NOW },
  );
  // The database stamps createdAt with the real time: move it to the test's "now".
  return prisma.order.update({ where: { number: order.number }, data: { createdAt: NOW } });
}

beforeAll(async () => {
  ownerCookie = await cookieOf(testEnv.SEED_ADMIN_EMAIL, testEnv.SEED_ADMIN_PASSWORD);
  staffCookie = await cookieOf(testEnv.SEED_STAFF_EMAIL, testEnv.SEED_STAFF_PASSWORD);
  ownerId = (await request(app).get('/api/auth/me').set('Cookie', ownerCookie)).body.user.id;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: '@people.test' } } });
  await prisma.$disconnect();
});

describe('overview stats', () => {
  it('counts today, the week and the month in the shop calendar, cancelled orders left out', async () => {
    const before = await getStats(NOW);
    const first = await place('Amal', '+212600002001'); // 150 + 30 delivery
    await place('Badr', '+212600002002', 2); // 300 + 30
    const cancelled = await place('Chama', '+212600002003', 3); // 450 + 30, then cancelled
    await changeOrderStatus(cancelled.id, { status: 'CANCELLED' }, null);
    const after = await getStats(NOW);

    expect(after.today).toBe('2027-03-10');
    expect(after.ordersToday - before.ordersToday).toBe(3);
    expect(after.revenue.today.amount - before.revenue.today.amount).toBe(18000 + 33000);
    expect(after.revenue.week.amount - before.revenue.week.amount).toBe(51000);
    expect(after.revenue.month.amount - before.revenue.month.amount).toBe(51000);
    expect(after.pendingCount - before.pendingCount).toBe(2);

    const evening = (stats: AdminStats) =>
      stats.deliveriesToday.find((slot) => slot.key === 'evening')?.count ?? 0;
    expect(evening(after) - evening(before)).toBe(2);
    expect(after.deliveriesToday.map((slot) => slot.key)).toEqual([
      'morning',
      'afternoon',
      'evening',
    ]);

    const single = after.topProducts.find((product) => product.productId === 'p-011');
    expect(single?.name).toEqual({ fr: 'Rose Solitaire', en: 'Single Rose' });
    expect(after.recentOrders[0]!.number).toBe(cancelled.number);
    expect(after.recentOrders.map((order) => order.number)).toContain(first.number);
  });

  it('is open to STAFF and refuses signed-out requests', async () => {
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    const response = await request(app).get('/api/admin/stats').set('Cookie', staffCookie);
    expect(response.status).toBe(200);
    expect(response.body.revenue.today.currency).toBe('MAD');
  });
});

describe('customers', () => {
  const list = (query: Record<string, string>) =>
    request(app).get('/api/admin/customers').query(query).set('Cookie', staffCookie);

  it('lists customers with their orders, spending (without cancelled) and last order', async () => {
    const response = await list({ q: TAG, sort: 'name', dir: 'asc' });
    expect(response.status).toBe(200);
    const body = response.body as AdminCustomerList;
    expect(body.items.map((item) => item.name)).toEqual([
      `${TAG} Amal`,
      `${TAG} Badr`,
      `${TAG} Chama`,
    ]);
    const chama = body.items[2]!;
    expect(chama).toMatchObject({ orderCount: 1, totalSpent: { amount: 0, currency: 'MAD' } });
    expect(body.items[1]!.totalSpent.amount).toBe(33000);
    expect(body.items[0]!.lastOrderAt).not.toBeNull();
  });

  it('searches by phone digits and email, sorts and pages', async () => {
    expect(
      (await list({ q: '600002002' })).body.items.map((item: { name: string }) => item.name),
    ).toEqual([`${TAG} Badr`]);
    expect((await list({ q: 'chama@client' })).body.total).toBe(1);
    const byOrders = (await list({ sort: 'orderCount', dir: 'desc', pageSize: '2' })).body;
    expect(byOrders.items).toHaveLength(2);
    expect(byOrders.items[0].orderCount).toBeGreaterThanOrEqual(byOrders.items[1].orderCount);
    expect((await list({ sort: 'phone' })).status).toBe(400);
  });

  it('shows one customer with every order, newest first', async () => {
    const id = (await list({ q: `${TAG} Badr` })).body.items[0].id;
    const response = await request(app)
      .get(`/api/admin/customers/${id}`)
      .set('Cookie', staffCookie);
    expect(response.status).toBe(200);
    const customer = response.body.customer as AdminCustomerDetail;
    expect(customer.orders).toHaveLength(1);
    expect(customer.orders[0]).toMatchObject({ itemCount: 2, total: { amount: 33000 } });
    const missing = await request(app).get('/api/admin/customers/nope').set('Cookie', staffCookie);
    expect(missing.body.error.code).toBe('CUSTOMER_NOT_FOUND');
    expect((await request(app).get('/api/admin/customers')).status).toBe(401);
  });
});

describe('users', () => {
  const owner = (method: 'get' | 'post' | 'patch', path: string) =>
    request(app)[method](path).set('Cookie', ownerCookie);

  it('lists accounts without password hashes; STAFF are refused', async () => {
    const response = await owner('get', '/api/admin/users');
    expect(response.status).toBe(200);
    const users = response.body.items as AdminUser[];
    expect(users.map((user) => user.email)).toEqual(
      expect.arrayContaining([testEnv.SEED_ADMIN_EMAIL, testEnv.SEED_STAFF_EMAIL]),
    );
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    expect(
      (await request(app).post('/api/admin/users').set('Cookie', staffCookie).send({})).status,
    ).toBe(403);
  });

  it('creates an account that can sign in, and refuses a taken email or a short password', async () => {
    const created = await owner('post', '/api/admin/users').send({
      name: 'Nouvelle',
      email: ' Nouvelle@People.test ',
      role: 'STAFF',
      password: 'a-long-enough-password',
    });
    expect(created.status).toBe(201);
    expect(created.body.user).toMatchObject({
      email: 'nouvelle@people.test',
      role: 'STAFF',
      active: true,
    });
    expect((await login('nouvelle@people.test', 'a-long-enough-password')).status).toBe(200);

    const taken = await owner('post', '/api/admin/users').send({
      name: 'Encore',
      email: 'nouvelle@people.test',
      role: 'STAFF',
      password: 'a-long-enough-password',
    });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('EMAIL_TAKEN');

    const short = await owner('post', '/api/admin/users').send({
      name: 'Court',
      email: 'court@people.test',
      role: 'STAFF',
      password: 'short',
    });
    expect(short.status).toBe(400);
    expect(short.body.error.details.password).toContain('tooShort');
  });

  it('switches an account off (its sessions end) and back on', async () => {
    const { body } = await owner('post', '/api/admin/users').send({
      name: 'Temporaire',
      email: 'temporaire@people.test',
      role: 'STAFF',
      password: 'a-long-enough-password',
    });
    const cookie = await cookieOf('temporaire@people.test', 'a-long-enough-password');
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(200);

    const off = await owner('patch', `/api/admin/users/${body.user.id}`).send({ active: false });
    expect(off.body.user.active).toBe(false);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await login('temporaire@people.test', 'a-long-enough-password')).status).toBe(401);

    await owner('patch', `/api/admin/users/${body.user.id}`).send({ active: true });
    expect((await login('temporaire@people.test', 'a-long-enough-password')).status).toBe(200);
  });

  it('resets a password: the old one stops working and sessions end', async () => {
    const { body } = await owner('post', '/api/admin/users').send({
      name: 'Oublieuse',
      email: 'oublieuse@people.test',
      role: 'STAFF',
      password: 'the-first-password-1',
    });
    const cookie = await cookieOf('oublieuse@people.test', 'the-first-password-1');
    // Sessions are compared to the second: make sure the reset comes later.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const reset = await owner('post', `/api/admin/users/${body.user.id}/reset-password`).send({
      password: 'the-second-password-2',
    });
    expect(reset.status).toBe(204);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await login('oublieuse@people.test', 'the-first-password-1')).status).toBe(401);
    expect((await login('oublieuse@people.test', 'the-second-password-2')).status).toBe(200);
  }, 20_000);

  it('never lets you change your own role or access, nor leaves the shop without an owner', async () => {
    const self = await owner('patch', `/api/admin/users/${ownerId}`).send({ active: false });
    expect(self.status).toBe(409);
    expect(self.body.error.code).toBe('CANNOT_CHANGE_SELF');
    expect(
      (await owner('patch', `/api/admin/users/${ownerId}`).send({ role: 'STAFF' })).status,
    ).toBe(409);
    // Renaming yourself is fine.
    expect(
      (await owner('patch', `/api/admin/users/${ownerId}`).send({ name: 'Owner' })).status,
    ).toBe(200);

    // Two owners demote each other at the same moment: only one can win, so an owner is left.
    // (Called on the service: over HTTP the auth check may already see the first change.)
    const { body } = await owner('post', '/api/admin/users').send({
      name: 'Deuxième',
      email: 'deuxieme@people.test',
      role: 'OWNER',
      password: 'a-long-enough-password',
    });
    const secondId = body.user.id as string;
    try {
      const results = await Promise.allSettled([
        updateUser(ownerId, secondId, { role: 'STAFF' }),
        updateUser(secondId, ownerId, { role: 'STAFF' }),
      ]);
      expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
      const refused = results.find((result) => result.status === 'rejected');
      expect((refused as PromiseRejectedResult).reason).toMatchObject({
        status: 409,
        code: 'LAST_OWNER',
      });
      expect(await prisma.user.count({ where: { role: 'OWNER', active: true } })).toBe(1);
    } finally {
      await prisma.user.update({ where: { id: ownerId }, data: { role: 'OWNER', active: true } });
    }
  });
});

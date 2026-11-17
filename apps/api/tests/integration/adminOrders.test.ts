import type { AdminOrderDetail, AdminOrderList } from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';
import { placeOrder } from '../../src/services/order.service';
import { testEnv } from './testEnv';

const app = createApp(env);

afterAll(() => prisma.$disconnect());
afterEach(() => vi.useRealTimers());

// Monday 16 November 2026, 10:00 in Tangier: orders are placed "now" at this time.
const MORNING = new Date('2026-11-16T10:00:00+01:00');

let ownerCookie = '';
let staffCookie = '';

async function login(email: string, password: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0]!.split(';')[0]!;
}

/** Orders of this file only: every customer name starts with this, so other files' orders never interfere. */
const TAG = 'Liste Admin';

type Placed = { id: string; number: string };
const placed: Record<string, Placed> = {};

async function placeTagged(
  key: string,
  options: { name: string; phone: string; date: string; productId?: string; quantity?: number },
) {
  const { order } = await placeOrder(
    {
      locale: 'fr',
      customer: { fullName: `${TAG} ${options.name}`, phone: options.phone },
      delivery: {
        date: options.date,
        slotId: 'afternoon',
        recipientName: `Destinataire ${options.name}`,
        recipientPhone: '0612345678',
        address: '12 rue de la Liberté, Tanger',
        anonymous: false,
      },
      lines: [
        {
          productId: options.productId ?? 'p-011',
          size: 'classic',
          addOnIds: [],
          quantity: options.quantity ?? 1,
        },
      ],
    },
    undefined,
    { now: MORNING },
  );
  const row = await prisma.order.findUniqueOrThrow({ where: { number: order.number } });
  placed[key] = { id: row.id, number: order.number };
}

const list = (query: Record<string, string>, cookie = staffCookie) =>
  request(app)
    .get('/api/admin/orders')
    .query({ q: TAG, ...query })
    .set('Cookie', cookie);

const numbers = (body: AdminOrderList) => body.items.map((item) => item.number);

beforeAll(async () => {
  ownerCookie = await login(testEnv.SEED_ADMIN_EMAIL, testEnv.SEED_ADMIN_PASSWORD);
  staffCookie = await login(testEnv.SEED_STAFF_EMAIL, testEnv.SEED_STAFF_PASSWORD);

  // 150 MAD × quantity (+ 30 delivery below 500): totals 180, 330, 480.
  await placeTagged('today', { name: 'Amina', phone: '+212600001111', date: '2026-11-16' });
  await placeTagged('tomorrow', {
    name: 'Brahim',
    phone: '0622223333',
    date: '2026-11-17',
    quantity: 2,
  });
  await placeTagged('later', {
    name: 'Chama',
    phone: '0644445555',
    date: '2026-11-20',
    quantity: 3,
  });

  // Order dates, in UTC. 23:30 UTC on the 10th is 00:30 on the 11th in Tangier.
  await prisma.order.update({
    where: { id: placed.today!.id },
    data: { createdAt: new Date('2026-11-10T23:30:00Z') },
  });
  await prisma.order.update({
    where: { id: placed.tomorrow!.id },
    data: { createdAt: new Date('2026-11-12T12:00:00Z') },
  });
  await prisma.order.update({
    where: { id: placed.later!.id },
    data: { createdAt: new Date('2026-11-14T12:00:00Z') },
  });
});

describe('access', () => {
  it('answers 401 to every admin order route when signed out', async () => {
    const id = placed.today!.id;
    const calls = [
      request(app).get('/api/admin/orders'),
      request(app).get(`/api/admin/orders/${id}`),
      request(app).patch(`/api/admin/orders/${id}/status`).send({ status: 'CONFIRMED' }),
      request(app).patch(`/api/admin/orders/${id}/notes`).send({ notes: 'x' }),
    ];
    for (const response of await Promise.all(calls)) {
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('lets staff and owners read orders, never from a cache', async () => {
    for (const cookie of [staffCookie, ownerCookie]) {
      const response = await list({}, cookie);
      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    }
  });
});

describe('GET /api/admin/orders', () => {
  it('lists newest first by default, with what the table shows', async () => {
    const response = await list({});
    expect(numbers(response.body)).toEqual([
      placed.later!.number,
      placed.tomorrow!.number,
      placed.today!.number,
    ]);
    expect(response.body).toMatchObject({ total: 3, page: 1, pageSize: 20 });
    expect(response.body.items[1]).toMatchObject({
      status: 'PENDING',
      deliveryDate: '2026-11-17',
      timeSlot: { start: '12:00', end: '16:00' },
      customer: { name: `${TAG} Brahim`, phone: '0622223333' },
      recipientName: 'Destinataire Brahim',
      total: { amount: 33000, currency: 'MAD' },
      itemCount: 2,
    });
  });

  it('sorts by total, delivery date or number, both ways', async () => {
    expect(numbers((await list({ sort: 'total', dir: 'asc' })).body)).toEqual([
      placed.today!.number,
      placed.tomorrow!.number,
      placed.later!.number,
    ]);
    expect(numbers((await list({ sort: 'deliveryDate', dir: 'desc' })).body)).toEqual([
      placed.later!.number,
      placed.tomorrow!.number,
      placed.today!.number,
    ]);
    const byNumber = numbers((await list({ sort: 'number', dir: 'asc' })).body);
    expect(byNumber).toEqual([...byNumber].sort());
  });

  it('paginates', async () => {
    const page2 = await list({ pageSize: '2', page: '2' });
    expect(page2.body).toMatchObject({ total: 3, page: 2, pageSize: 2 });
    expect(numbers(page2.body)).toEqual([placed.today!.number]);
  });

  it('searches by order number, customer name, and phone digits', async () => {
    const byNumber = await list({ q: placed.tomorrow!.number.toLowerCase() });
    expect(numbers(byNumber.body)).toEqual([placed.tomorrow!.number]);

    const byName = await list({ q: `${TAG} chama` });
    expect(numbers(byName.body)).toEqual([placed.later!.number]);

    // Spaces and dashes typed by staff are ignored: only digits are compared.
    const byPhone = await request(app)
      .get('/api/admin/orders')
      .query({ q: '06 22-22 33' })
      .set('Cookie', staffCookie);
    expect(numbers(byPhone.body)).toContain(placed.tomorrow!.number);
  });

  it('filters by delivery day, and by today in the shop’s time zone', async () => {
    expect(numbers((await list({ deliveryDate: '2026-11-20' })).body)).toEqual([
      placed.later!.number,
    ]);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(MORNING);
    expect(numbers((await list({ today: '1' })).body)).toEqual([placed.today!.number]);
  });

  it('filters by order date in the shop’s calendar, not UTC', async () => {
    // Placed 2026-11-10 23:30 UTC = 2026-11-11 00:30 in Tangier.
    expect(numbers((await list({ from: '2026-11-11', to: '2026-11-11' })).body)).toEqual([
      placed.today!.number,
    ]);
    expect(numbers((await list({ to: '2026-11-10' })).body)).toEqual([]);
    expect(numbers((await list({ from: '2026-11-12', to: '2026-11-13' })).body)).toEqual([
      placed.tomorrow!.number,
    ]);
  });

  it('filters by status', async () => {
    expect((await list({ status: 'DELIVERED' })).body.total).toBe(0);
    expect((await list({ status: 'PENDING' })).body.total).toBeGreaterThanOrEqual(1);
  });

  it('rejects invalid filters with field details', async () => {
    for (const query of [
      { status: 'LOST' },
      { page: '0' },
      { from: '2026-02-30' },
      { sort: 'name' },
    ]) {
      const response = await list(query);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }
  });
});

describe('GET /api/admin/orders/:id', () => {
  it('returns the order with items, customer, delivery and history', async () => {
    const response = await request(app)
      .get(`/api/admin/orders/${placed.tomorrow!.id}`)
      .set('Cookie', staffCookie);
    expect(response.status).toBe(200);
    const order: AdminOrderDetail = response.body.order;
    expect(order).toMatchObject({
      number: placed.tomorrow!.number,
      status: 'PENDING',
      paymentMethod: 'PAY_ON_DELIVERY',
      customer: { name: `${TAG} Brahim`, phone: '0622223333', email: null },
      recipient: { name: 'Destinataire Brahim', phone: '0612345678' },
      address: '12 rue de la Liberté, Tanger',
      deliveryDate: '2026-11-17',
      timeSlot: { key: 'afternoon', start: '12:00', end: '16:00' },
      subtotal: { amount: 30000, currency: 'MAD' },
      deliveryFee: { amount: 3000, currency: 'MAD' },
      total: { amount: 33000, currency: 'MAD' },
      notes: null,
    });
    expect(order.items).toEqual([
      expect.objectContaining({
        productId: 'p-011',
        variantSize: 'classic',
        unitPrice: { amount: 15000, currency: 'MAD' },
        quantity: 2,
        lineTotal: { amount: 30000, currency: 'MAD' },
        addOns: [],
      }),
    ]);
    expect(order.history).toEqual([
      expect.objectContaining({ fromStatus: null, toStatus: 'PENDING', changedBy: null }),
    ]);
  });

  it('answers 404 for an unknown order', async () => {
    const response = await request(app).get('/api/admin/orders/nope').set('Cookie', staffCookie);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('ORDER_NOT_FOUND');
  });
});

describe('PATCH /api/admin/orders/:id/status', () => {
  const change = (id: string, body: object, cookie = staffCookie) =>
    request(app).patch(`/api/admin/orders/${id}/status`).send(body).set('Cookie', cookie);

  it('moves an order step by step, recording who did it and why', async () => {
    const id = placed.tomorrow!.id;
    const confirmed = await change(id, { status: 'CONFIRMED', note: 'Client rappelé' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.order.status).toBe('CONFIRMED');

    for (const status of ['PREPARING', 'OUT_FOR_DELIVERY']) {
      expect((await change(id, { status }, ownerCookie)).status).toBe(200);
    }
    const delivered = await change(id, { status: 'DELIVERED' });
    const history: AdminOrderDetail['history'] = delivered.body.order.history;
    expect(history.map((entry) => [entry.fromStatus, entry.toStatus])).toEqual([
      [null, 'PENDING'],
      ['PENDING', 'CONFIRMED'],
      ['CONFIRMED', 'PREPARING'],
      ['PREPARING', 'OUT_FOR_DELIVERY'],
      ['OUT_FOR_DELIVERY', 'DELIVERED'],
    ]);
    expect(history[1]).toMatchObject({ note: 'Client rappelé', changedBy: { name: 'Staff' } });
    expect(history[2]).toMatchObject({ note: null, changedBy: { name: 'Owner' } });
  });

  it('refuses skipped steps, going back, and any change after delivery', async () => {
    const pending = placed.later!.id;
    for (const status of ['PREPARING', 'DELIVERED', 'PENDING']) {
      const response = await change(pending, { status });
      expect(response.status).toBe(409);
      expect(response.body.error).toMatchObject({
        code: 'INVALID_STATUS_TRANSITION',
        details: { from: 'PENDING', to: status, allowed: ['CONFIRMED', 'CANCELLED'] },
      });
    }
    // Delivered in the previous test: final.
    const delivered = await change(placed.tomorrow!.id, { status: 'CANCELLED' });
    expect(delivered.status).toBe(409);
    expect(delivered.body.error.details.allowed).toEqual([]);
  });

  it('cancels from any status before delivery, and then nothing more', async () => {
    const id = placed.later!.id;
    expect((await change(id, { status: 'CONFIRMED' })).status).toBe(200);
    expect((await change(id, { status: 'PREPARING' })).status).toBe(200);
    const cancelled = await change(id, { status: 'CANCELLED', note: 'Le client a annulé' });
    expect(cancelled.body.order.status).toBe('CANCELLED');
    expect((await change(id, { status: 'CONFIRMED' })).status).toBe(409);
  });

  it('lets only one of two simultaneous identical changes through', async () => {
    const id = placed.today!.id;
    const responses = await Promise.all([
      change(id, { status: 'CONFIRMED' }),
      change(id, { status: 'CONFIRMED' }, ownerCookie),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const entries = await prisma.orderStatusHistory.count({
      where: { orderId: id, toStatus: 'CONFIRMED' },
    });
    expect(entries).toBe(1);
  });

  it('validates the body and the order id', async () => {
    expect((await change(placed.today!.id, { status: 'SHIPPED' })).status).toBe(400);
    expect(
      (await change(placed.today!.id, { status: 'PREPARING', note: 'x'.repeat(501) })).status,
    ).toBe(400);
    expect((await change('nope', { status: 'CONFIRMED' })).status).toBe(404);
  });
});

describe('PATCH /api/admin/orders/:id/notes', () => {
  const notes = (id: string, body: object) =>
    request(app).patch(`/api/admin/orders/${id}/notes`).send(body).set('Cookie', staffCookie);

  it('saves, then clears, internal notes', async () => {
    const id = placed.today!.id;
    const saved = await notes(id, { notes: '  Sonner deux fois  ' });
    expect(saved.status).toBe(200);
    expect(saved.body.order.notes).toBe('Sonner deux fois');
    const cleared = await notes(id, { notes: '' });
    expect(cleared.body.order.notes).toBeNull();
  });

  it('refuses notes that are too long, and unknown orders', async () => {
    expect((await notes(placed.today!.id, { notes: 'x'.repeat(2001) })).status).toBe(400);
    expect((await notes('nope', { notes: 'x' })).status).toBe(404);
  });
});

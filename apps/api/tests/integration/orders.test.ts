import { addDays, shopClock, type Order } from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { logger } from '../../src/lib/logger';
import { prisma } from '../../src/lib/prisma';
import { placeOrder } from '../../src/services/order.service';

const app = createApp(env);

afterAll(() => prisma.$disconnect());
afterEach(() => vi.restoreAllMocks());

/*
 * Most cases call the service directly with a fixed clock; a few go through
 * HTTP to check the route, headers and status codes (the route is rate limited
 * to 10 requests per 15 minutes, so HTTP calls are kept few).
 */

// Monday 16 November 2026, 10:00 in Tangier (UTC+1): before the 14:00 cutoff.
const MORNING = new Date('2026-11-16T10:00:00+01:00');
const AFTERNOON = new Date('2026-11-16T15:00:00+01:00');
const TODAY = '2026-11-16';
const TOMORROW = '2026-11-17';

let phoneCounter = 100;
/** A fresh customer phone per test, so customers don't mix between tests. */
const newPhone = () => `+21260000${String((phoneCounter += 1)).padStart(4, '0')}`;

type Line = { productId: string; size: string; addOnIds: string[]; quantity: number };

function orderBody(overrides: { date?: string; slotId?: string; lines?: Line[] } = {}) {
  return {
    locale: 'fr',
    customer: { fullName: 'Amina Test', phone: newPhone(), email: 'amina@example.com' },
    delivery: {
      date: overrides.date ?? TOMORROW,
      slotId: overrides.slotId ?? 'afternoon',
      recipientName: 'Yasmine Recipient',
      recipientPhone: '06 12 34 56 78',
      address: '12 rue de la Liberté, Tanger',
      giftMessage: 'Joyeux anniversaire !',
      anonymous: false,
    },
    // Jardin d'Été, Deluxe (450 MAD) + vase (120 MAD), twice: 1140 MAD, free delivery.
    lines: overrides.lines ?? [
      { productId: 'p-001', size: 'deluxe', addOnIds: ['vase'], quantity: 2 },
    ],
  };
}

const mad = (amount: number) => ({ amount, currency: 'MAD' });
const place = (body: unknown, key?: string, now = MORNING) => placeOrder(body, key, { now });

/** For HTTP calls the server uses the real clock: tomorrow in the shop is always bookable. */
const realTomorrow = () => addDays(shopClock('Africa/Casablanca').date, 1);

describe('POST /api/orders', () => {
  it('creates the order with server prices, snapshots and a first status', async () => {
    const notify = vi.spyOn(logger, 'info');
    const body = orderBody({ date: realTomorrow() });
    const response = await request(app).post('/api/orders').send(body);

    expect(response.status).toBe(201);
    const order: Order = response.body.order;
    expect(order.number).toMatch(/^WB-\d{6}-[A-HJ-NP-Z2-9]{4}$/);
    expect(order.subtotal).toEqual(mad(114000));
    expect(order.deliveryFee).toEqual(mad(0));
    expect(order.total).toEqual(mad(114000));
    expect(order.paymentMethod).toBe('cod');
    expect(order.delivery).toMatchObject({
      date: body.delivery.date,
      slot: { id: 'afternoon', start: '12:00', end: '16:00' },
      recipient: { name: 'Yasmine Recipient', phone: '0612345678' },
    });
    expect(order.lines).toEqual([
      expect.objectContaining({
        productId: 'p-001',
        slug: 'jardin-d-ete',
        size: 'deluxe',
        showSize: true,
        unitPrice: mad(45000),
        quantity: 2,
        addOns: [
          { id: 'vase', name: { fr: 'Vase en verre', en: 'Vase en verre' }, price: mad(12000) },
        ],
      }),
    ]);

    const saved = await prisma.order.findUniqueOrThrow({
      where: { number: order.number },
      include: { customer: true, items: { include: { addOns: true } }, statusHistory: true },
    });
    expect(saved).toMatchObject({
      status: 'PENDING',
      paymentMethod: 'PAY_ON_DELIVERY',
      locale: 'fr',
    });
    expect(saved.customer).toMatchObject({ name: 'Amina Test', phone: body.customer.phone });
    expect(saved.items).toEqual([
      expect.objectContaining({
        productName: 'Jardin d’Été',
        variantSize: 'DELUXE',
        variantLabel: 'Deluxe',
        unitPrice: 45000,
        quantity: 2,
        lineTotal: 114000,
        imageUrl: expect.stringContaining('unsplash'),
        addOns: [expect.objectContaining({ addOnId: 'vase', name: 'Vase en verre', price: 12000 })],
      }),
    ]);
    expect(saved.statusHistory).toEqual([
      expect.objectContaining({ fromStatus: null, toStatus: 'PENDING', changedById: null }),
    ]);
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'order.created', orderNumber: order.number }),
      'New order',
    );
  });

  it('ignores any price or total sent by the browser', async () => {
    const body = orderBody({ date: realTomorrow() });
    const tampered = {
      ...body,
      lines: body.lines.map((line) => ({ ...line, unitPrice: mad(1), price: mad(1) })),
      subtotal: mad(1),
      deliveryFee: mad(0),
      total: mad(1),
    };
    const response = await request(app).post('/api/orders').send(tampered);
    expect(response.status).toBe(201);
    expect(response.body.order.total).toEqual(mad(114000));
    const saved = await prisma.order.findUniqueOrThrow({
      where: { number: response.body.order.number },
    });
    expect(saved.total).toBe(114000);
  });

  it('rejects a recipient phone that is not local, with field details', async () => {
    const body = orderBody({ date: realTomorrow() });
    body.delivery.recipientPhone = '+33 6 12 34 56 78';
    const response = await request(app).post('/api/orders').send(body);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual({ 'delivery.recipientPhone': ['localPhone'] });
  });
});

describe('idempotency', () => {
  it('returns the same order when the same key is sent again', async () => {
    const body = orderBody({ date: realTomorrow() });
    const key = 'checkout-attempt-0001-abcdef';
    const first = await request(app).post('/api/orders').set('Idempotency-Key', key).send(body);
    const second = await request(app).post('/api/orders').set('Idempotency-Key', key).send(body);

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.headers['idempotent-replayed']).toBe('true');
    expect(second.body.order).toEqual(first.body.order);
    expect(await prisma.order.count({ where: { idempotencyKey: key } })).toBe(1);

    const other = await request(app)
      .post('/api/orders')
      .set('Idempotency-Key', key)
      .send({
        ...body,
        lines: [{ productId: 'p-003', size: 'classic', addOnIds: [], quantity: 1 }],
      });
    expect(other.status).toBe(422);
    expect(other.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('creates one order when the same key arrives twice at once', async () => {
    const body = orderBody();
    const key = 'double-click-0002-abcdefgh';
    const results = await Promise.all([place(body, key), place(body, key)]);
    expect(results.map((result) => result.replayed).sort()).toEqual([false, true]);
    expect(results[0].order.number).toBe(results[1].order.number);
    expect(await prisma.order.count({ where: { idempotencyKey: key } })).toBe(1);
  });
});

describe('pricing', () => {
  it('charges the delivery fee below the free-delivery amount', async () => {
    // Single-size product at 150 MAD: 150 + 30 delivery.
    const { order } = await place(
      orderBody({ lines: [{ productId: 'p-011', size: 'classic', addOnIds: [], quantity: 1 }] }),
    );
    expect(order).toMatchObject({
      subtotal: mad(15000),
      deliveryFee: mad(3000),
      total: mad(18000),
    });
    expect(order.lines[0]!.showSize).toBe(false);
  });

  it('refuses with PRICE_CHANGED when the total the customer saw is out of date', async () => {
    const body = { ...orderBody(), expectedTotal: mad(100000) };
    await expect(place(body)).rejects.toMatchObject({
      status: 409,
      code: 'PRICE_CHANGED',
      details: { total: mad(114000) },
    });
    await expect(place({ ...body, expectedTotal: mad(114000) })).resolves.toBeDefined();
  });
});

describe('unavailable products, sizes and add-ons', () => {
  const lineFor = (line: Partial<Line>): Line => ({
    productId: 'p-001',
    size: 'classic',
    addOnIds: [],
    quantity: 1,
    ...line,
  });

  it('refuses an out-of-stock product', async () => {
    await expect(
      place(orderBody({ lines: [lineFor({ productId: 'p-012' })] })),
    ).rejects.toMatchObject({
      status: 409,
      code: 'PRODUCT_UNAVAILABLE',
      details: { productId: 'p-012' },
    });
  });

  it('refuses an inactive or unknown product', async () => {
    await prisma.product.update({ where: { id: 'p-002' }, data: { active: false } });
    try {
      await expect(
        place(orderBody({ lines: [lineFor({ productId: 'p-002' })] })),
      ).rejects.toMatchObject({
        code: 'PRODUCT_UNAVAILABLE',
      });
    } finally {
      await prisma.product.update({ where: { id: 'p-002' }, data: { active: true } });
    }
    await expect(
      place(orderBody({ lines: [lineFor({ productId: 'p-999' })] })),
    ).rejects.toMatchObject({
      code: 'PRODUCT_UNAVAILABLE',
    });
  });

  it('refuses a size the product does not have', async () => {
    await expect(
      place(orderBody({ lines: [lineFor({ productId: 'p-011', size: 'grand' })] })),
    ).rejects.toMatchObject({ status: 422, code: 'VARIANT_UNAVAILABLE' });
  });

  it('refuses an add-on not offered with the product, or inactive', async () => {
    // p-013 offers no add-ons.
    await expect(
      place(orderBody({ lines: [lineFor({ productId: 'p-013', addOnIds: ['vase'] })] })),
    ).rejects.toMatchObject({
      status: 422,
      code: 'ADD_ON_UNAVAILABLE',
      details: { productId: 'p-013', addOnId: 'vase' },
    });

    await prisma.addOn.update({ where: { id: 'ballon' }, data: { active: false } });
    try {
      await expect(
        place(orderBody({ lines: [lineFor({ addOnIds: ['ballon'] })] })),
      ).rejects.toMatchObject({ code: 'ADD_ON_UNAVAILABLE' });
    } finally {
      await prisma.addOn.update({ where: { id: 'ballon' }, data: { active: true } });
    }
  });
});

describe('delivery date and slot', () => {
  it('refuses today after the cutoff', async () => {
    await expect(place(orderBody({ date: TODAY }), undefined, AFTERNOON)).rejects.toMatchObject({
      status: 409,
      code: 'CUTOFF_PASSED',
    });
  });

  it('accepts today before the cutoff, but not a slot starting within the lead time', async () => {
    await expect(place(orderBody({ date: TODAY, slotId: 'afternoon' }))).resolves.toBeDefined();
    await expect(place(orderBody({ date: TODAY, slotId: 'morning' }))).rejects.toMatchObject({
      code: 'SLOT_UNAVAILABLE',
    });
  });

  it('refuses past dates, dates beyond the window, and unknown or inactive slots', async () => {
    await expect(place(orderBody({ date: '2026-11-15' }))).rejects.toMatchObject({
      code: 'DATE_UNAVAILABLE',
    });
    await expect(place(orderBody({ date: '2026-12-01' }))).rejects.toMatchObject({
      code: 'DATE_UNAVAILABLE',
    });
    await expect(place(orderBody({ slotId: 'midnight' }))).rejects.toMatchObject({
      code: 'SLOT_UNAVAILABLE',
    });
    await prisma.timeSlot.update({ where: { key: 'evening' }, data: { active: false } });
    try {
      await expect(place(orderBody({ slotId: 'evening' }))).rejects.toMatchObject({
        code: 'SLOT_UNAVAILABLE',
      });
    } finally {
      await prisma.timeSlot.update({ where: { key: 'evening' }, data: { active: true } });
    }
  });
});

describe('order numbers and the transaction', () => {
  it('retries with a new number when the generated one is taken', async () => {
    const { order: existing } = await place(orderBody());
    const numbers = [existing.number, 'WB-261116-RTRY'];
    const { order } = await placeOrder(orderBody(), undefined, {
      now: MORNING,
      generateNumber: () => numbers.shift()!,
    });
    expect(order.number).toBe('WB-261116-RTRY');
  });

  it('rolls everything back when saving fails: no customer, no order, no items', async () => {
    const { order: existing } = await place(orderBody());
    const body = orderBody();
    const before = { orders: await prisma.order.count(), items: await prisma.orderItem.count() };

    // Every number collides: the last attempt fails after the customer was written.
    await expect(
      placeOrder(body, undefined, { now: MORNING, generateNumber: () => existing.number }),
    ).rejects.toMatchObject({ code: 'P2002' });

    expect(await prisma.customer.findUnique({ where: { phone: body.customer.phone } })).toBeNull();
    expect(await prisma.order.count()).toBe(before.orders);
    expect(await prisma.orderItem.count()).toBe(before.items);
  });
});

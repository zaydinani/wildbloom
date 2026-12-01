import type { AdminDeliverySettings, AdminStoreSettings } from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';
import { testEnv } from './testEnv';

const app = createApp(env);
let ownerCookie = '';
let staffCookie = '';
let original: { delivery: AdminDeliverySettings; store: AdminStoreSettings };

async function login(email: string, password: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0]!.split(';')[0]!;
}

const owner = (method: 'get' | 'post' | 'put' | 'delete', path: string) =>
  request(app)[method](path).set('Cookie', ownerCookie);

beforeAll(async () => {
  ownerCookie = await login(testEnv.SEED_ADMIN_EMAIL, testEnv.SEED_ADMIN_PASSWORD);
  staffCookie = await login(testEnv.SEED_STAFF_EMAIL, testEnv.SEED_STAFF_PASSWORD);
  original = {
    delivery: (await owner('get', '/api/admin/delivery')).body,
    store: (await owner('get', '/api/admin/settings')).body.settings,
  };
});

// Other test files rely on the seeded settings and slots: put them back.
afterAll(async () => {
  await owner('put', '/api/admin/delivery').send(original.delivery.rules);
  await owner('put', '/api/admin/settings').send(original.store);
  await prisma.timeSlot.deleteMany({ where: { key: { startsWith: 'test-' } } });
  for (const slot of original.delivery.slots) {
    await prisma.timeSlot.update({
      where: { id: slot.id },
      data: { active: slot.active, sortOrder: slot.sortOrder },
    });
  }
  await prisma.$disconnect();
});

describe('owner-only settings', () => {
  it('refuse STAFF and signed-out requests', async () => {
    for (const path of ['/api/admin/delivery', '/api/admin/settings', '/api/admin/users']) {
      expect((await request(app).get(path)).status).toBe(401);
      const asStaff = await request(app).get(path).set('Cookie', staffCookie);
      expect(asStaff.status).toBe(403);
      expect(asStaff.body.error.code).toBe('FORBIDDEN');
    }
    const write = await request(app)
      .put('/api/admin/delivery')
      .set('Cookie', staffCookie)
      .send(original.delivery.rules);
    expect(write.status).toBe(403);
  });
});

describe('delivery rules', () => {
  it('reads the seeded rules and every slot', () => {
    expect(original.delivery).toMatchObject({
      currency: 'MAD',
      rules: { fee: 3000, freeAbove: 50000, sameDayCutoff: '14:00' },
    });
    expect(original.delivery.slots.map((slot) => slot.key)).toEqual([
      'morning',
      'afternoon',
      'evening',
    ]);
  });

  it('saves fee, free threshold and scheduling; checkout settings follow', async () => {
    const response = await owner('put', '/api/admin/delivery').send({
      fee: 4000,
      freeAbove: null,
      sameDayCutoff: '12:30',
      maxDaysAhead: 7,
      leadTimeMinutes: 60,
      closedDays: ['Su', 'Mo'],
    });
    expect(response.status).toBe(200);
    expect(response.body.rules).toEqual({
      fee: 4000,
      freeAbove: null,
      sameDayCutoff: '12:30',
      maxDaysAhead: 7,
      leadTimeMinutes: 60,
      closedDays: ['Su', 'Mo'],
    });
    const shop = (await request(app).get('/api/settings')).body;
    expect(shop.delivery).toMatchObject({
      fee: { amount: 4000, currency: 'MAD' },
      freeAbove: null,
      sameDayCutoff: '12:30',
      closedDays: ['Su', 'Mo'],
    });
  });

  it('refuses invalid rules with translatable messages', async () => {
    const response = await owner('put', '/api/admin/delivery').send({
      fee: -1,
      freeAbove: 1.5,
      sameDayCutoff: '25:00',
      maxDaysAhead: 400,
      leadTimeMinutes: 2000,
      closedDays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    });
    expect(response.status).toBe(400);
    const details = response.body.error.details as Record<string, string[]>;
    expect(details.fee).toContain('amount');
    expect(details.freeAbove).toContain('amount');
    expect(details.sameDayCutoff).toBeDefined();
    expect(details.maxDaysAhead).toContain('days');
    expect(details.leadTimeMinutes).toContain('minutes');
    expect(details.closedDays).toContain('allClosed');
  });
});

describe('time slots', () => {
  it('adds, edits, reorders and deletes a slot', async () => {
    const created = await owner('post', '/api/admin/delivery/slots').send({
      key: 'test-lunch',
      startTime: '12:00',
      endTime: '14:00',
      active: true,
    });
    expect(created.status).toBe(201);
    const slot = created.body.slot;
    expect(slot.sortOrder).toBeGreaterThan(
      Math.max(...original.delivery.slots.map((s) => s.sortOrder)),
    );

    const updated = await owner('put', `/api/admin/delivery/slots/${slot.id}`).send({
      key: 'test-lunch',
      startTime: '12:30',
      endTime: '14:30',
      active: true,
    });
    expect(updated.body.slot).toMatchObject({ startTime: '12:30', endTime: '14:30' });

    const ids = [slot.id, ...original.delivery.slots.map((s) => s.id)];
    const reordered = await owner('put', '/api/admin/delivery/slots/order').send({ ids });
    expect(reordered.status).toBe(200);
    expect(reordered.body.slots.map((s: { id: string }) => s.id)).toEqual(ids);
    const shop = (await request(app).get('/api/settings')).body;
    expect(shop.delivery.timeSlots[0]).toEqual({ id: 'test-lunch', start: '12:30', end: '14:30' });

    expect((await owner('delete', `/api/admin/delivery/slots/${slot.id}`)).status).toBe(204);
    const missing = await owner('put', '/api/admin/delivery/slots/order').send({ ids });
    expect(missing.status).toBe(422);
    expect(missing.body.error.code).toBe('SLOT_ORDER_MISMATCH');
  });

  it('refuses a key in use, an end before the start, and losing the last active slot', async () => {
    const taken = await owner('post', '/api/admin/delivery/slots').send({
      key: 'morning',
      startTime: '08:00',
      endTime: '09:00',
      active: true,
    });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('SLOT_KEY_TAKEN');

    const backwards = await owner('post', '/api/admin/delivery/slots').send({
      key: 'test-backwards',
      startTime: '15:00',
      endTime: '14:00',
      active: true,
    });
    expect(backwards.status).toBe(400);
    expect(backwards.body.error.details.endTime).toContain('endAfterStart');

    const [first, ...others] = original.delivery.slots;
    for (const slot of others) {
      const off = await owner('put', `/api/admin/delivery/slots/${slot.id}`).send({
        key: slot.key,
        startTime: slot.startTime,
        endTime: slot.endTime,
        active: false,
      });
      expect(off.status).toBe(200);
    }
    const last = await owner('put', `/api/admin/delivery/slots/${first!.id}`).send({
      key: first!.key,
      startTime: first!.startTime,
      endTime: first!.endTime,
      active: false,
    });
    expect(last.status).toBe(409);
    expect(last.body.error.code).toBe('LAST_ACTIVE_SLOT');
    expect((await owner('delete', `/api/admin/delivery/slots/${first!.id}`)).body.error.code).toBe(
      'LAST_ACTIVE_SLOT',
    );
  });
});

describe('shop details', () => {
  it('saves the details the storefront shows', async () => {
    const changed = {
      ...original.store,
      shopName: 'Wildbloom Test',
      city: { fr: 'Tétouan', en: 'Tetouan' },
      whatsappNumber: '212611111111',
      email: 'Contact@Shop.Test',
      openingHours: [{ days: ['Mo', 'Tu'], opens: '10:00', closes: '18:00' }],
    };
    const response = await owner('put', '/api/admin/settings').send(changed);
    expect(response.status).toBe(200);
    expect(response.body.settings).toMatchObject({
      email: 'contact@shop.test',
      shopName: 'Wildbloom Test',
    });
    const shop = (await request(app).get('/api/settings')).body;
    expect(shop).toMatchObject({
      shopName: 'Wildbloom Test',
      contact: { whatsapp: '212611111111', email: 'contact@shop.test' },
      address: { city: { fr: 'Tétouan', en: 'Tetouan' } },
      hours: [{ days: ['Mo', 'Tu'], opens: '10:00', closes: '18:00' }],
      delivery: { city: { fr: 'Tétouan', en: 'Tetouan' } },
    });
  });

  it('refuses invalid details', async () => {
    const response = await owner('put', '/api/admin/settings').send({
      ...original.store,
      shopName: '',
      whatsappNumber: '+212 6',
      email: 'nope',
      openingHours: [{ days: ['Mo'], opens: '18:00', closes: '10:00' }],
    });
    expect(response.status).toBe(400);
    const details = response.body.error.details as Record<string, string[]>;
    expect(details.shopName).toContain('required');
    expect(details.whatsappNumber).toContain('whatsapp');
    expect(details.email).toContain('email');
    expect(details['openingHours.0.closes']).toContain('closesAfterOpens');
  });
});

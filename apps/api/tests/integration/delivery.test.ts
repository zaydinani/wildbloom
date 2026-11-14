import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';

const app = createApp(env);

afterAll(() => prisma.$disconnect());
afterEach(() => vi.useRealTimers());

/** Freezes the clock (only Date: the database driver keeps its real timers). */
function setNow(iso: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(iso));
}

const slots = async (date: string) => {
  const response = await request(app).get('/api/delivery/slots').query({ date });
  expect(response.status).toBe(200);
  return response.body as {
    date: string;
    available: boolean;
    slots: { id: string; available: boolean }[];
  };
};

const availableIds = (body: Awaited<ReturnType<typeof slots>>) =>
  body.slots.filter((slot) => slot.available).map((slot) => slot.id);

// Seeded rules: cutoff 14:00, 90 minutes lead time, slots 09–12, 12–16, 16–20,
// 14 days ahead, shop time zone Africa/Casablanca (UTC+1 in November 2026).
describe('GET /api/delivery/slots', () => {
  it('before the cutoff: today is open, minus slots starting within the lead time', async () => {
    setNow('2026-11-16T10:00:00+01:00'); // Monday 10:00 in Tangier
    const today = await slots('2026-11-16');
    expect(today.available).toBe(true);
    // 10:00 + 90 min = 11:30: the 09:00 slot is too soon, 12:00 and 16:00 are fine.
    expect(availableIds(today)).toEqual(['afternoon', 'evening']);
  });

  it('judges the time in the shop time zone, not UTC', async () => {
    // 13:30 UTC is 14:30 in Tangier: past the cutoff, although UTC says 13:30.
    setNow('2026-11-16T13:30:00Z');
    expect((await slots('2026-11-16')).available).toBe(false);
  });

  it('after the cutoff: today is closed, tomorrow has every slot', async () => {
    setNow('2026-11-16T15:00:00+01:00');
    const today = await slots('2026-11-16');
    expect(today.available).toBe(false);
    expect(availableIds(today)).toEqual([]);

    const tomorrow = await slots('2026-11-17');
    expect(tomorrow.available).toBe(true);
    expect(availableIds(tomorrow)).toEqual(['morning', 'afternoon', 'evening']);
  });

  it('refuses past dates and dates beyond the booking window', async () => {
    setNow('2026-11-16T10:00:00+01:00');
    expect((await slots('2026-11-15')).available).toBe(false);
    expect((await slots('2026-11-30')).available).toBe(true); // 14 days ahead
    expect((await slots('2026-12-01')).available).toBe(false);
  });

  it('leaves out inactive time slots', async () => {
    setNow('2026-11-16T10:00:00+01:00');
    await prisma.timeSlot.update({ where: { key: 'evening' }, data: { active: false } });
    try {
      const body = await slots('2026-11-17');
      expect(body.slots.map((slot) => slot.id)).toEqual(['morning', 'afternoon']);
    } finally {
      await prisma.timeSlot.update({ where: { key: 'evening' }, data: { active: true } });
    }
  });

  it('rejects a malformed or impossible date', async () => {
    for (const date of ['tomorrow', '2026-02-30', '']) {
      const response = await request(app).get('/api/delivery/slots').query({ date });
      expect(response.status).toBe(400);
    }
  });
});

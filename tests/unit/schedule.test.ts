import { describe, expect, it } from 'vitest';
import type { TimeOfDay } from '@/config/types';
import {
  addDays,
  formatDayParts,
  formatDeliveryDate,
  getDeliveryDays,
  getSlotsFor,
  isSameDayOpen,
  isValidDelivery,
  shopClock,
  toMinutes,
  weekdayOf,
  type DeliveryRules,
  type ShopClock,
} from '@/lib/delivery/schedule';

const rules: DeliveryRules = {
  sameDayCutoff: '14:00',
  maxDaysAhead: 3,
  leadTimeMinutes: 90,
  closedDays: [],
  timeSlots: [
    { id: 'morning', start: '09:00', end: '12:00' },
    { id: 'afternoon', start: '12:00', end: '16:00' },
    { id: 'evening', start: '16:00', end: '20:00' },
  ],
};

/** A Tuesday. */
const TODAY = '2026-11-10';
const at = (time: TimeOfDay, date = TODAY): ShopClock => ({ date, minutes: toMinutes(time) });
const available = (slots: { id: string; available: boolean }[]) =>
  slots.filter((slot) => slot.available).map((slot) => slot.id);

describe('shopClock', () => {
  it('reads the time in the shop’s zone, not the visitor’s', () => {
    // Morocco is UTC+1.
    const clock = shopClock('Africa/Casablanca', new Date('2026-11-10T09:00:00Z'));
    expect(clock).toEqual({ date: TODAY, minutes: 10 * 60 });
  });

  it('rolls over to the shop’s next day while it is still yesterday in UTC', () => {
    const clock = shopClock('Africa/Casablanca', new Date('2026-11-10T23:30:00Z'));
    expect(clock).toEqual({ date: '2026-11-11', minutes: 30 });
  });
});

describe('date helpers', () => {
  it('converts times to minutes', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('14:30')).toBe(870);
  });

  it('adds days across months, years and leap days', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('finds the weekday', () => {
    expect(weekdayOf('2026-11-10')).toBe('Tu');
    expect(weekdayOf('2026-11-15')).toBe('Su');
  });

  it('formats dates without shifting the day', () => {
    expect(formatDeliveryDate('2026-11-10', 'en-GB')).toBe('Tuesday 10 November');
    expect(formatDayParts('2026-11-10', 'en-GB')).toEqual({ weekday: 'Tue', dayMonth: '10 Nov' });
  });
});

describe('same-day cutoff', () => {
  it('is open until just before the cutoff', () => {
    expect(isSameDayOpen(at('00:00'), rules)).toBe(true);
    expect(isSameDayOpen(at('13:59'), rules)).toBe(true);
  });

  it('closes exactly at the cutoff', () => {
    expect(isSameDayOpen(at('14:00'), rules)).toBe(false);
    expect(isSameDayOpen(at('18:00'), rules)).toBe(false);
  });
});

describe('time slots', () => {
  it('offers every slot on a later day', () => {
    expect(available(getSlotsFor('2026-11-11', at('19:00'), rules))).toEqual([
      'morning',
      'afternoon',
      'evening',
    ]);
  });

  it('keeps today’s slots only if they start after the lead time', () => {
    expect(available(getSlotsFor(TODAY, at('07:00'), rules))).toEqual([
      'morning',
      'afternoon',
      'evening',
    ]);
    expect(available(getSlotsFor(TODAY, at('10:00'), rules))).toEqual(['afternoon', 'evening']);
  });

  it('accepts a slot starting exactly at the end of the lead time', () => {
    expect(available(getSlotsFor(TODAY, at('10:30'), rules))).toContain('afternoon');
    expect(available(getSlotsFor(TODAY, at('10:31'), rules))).not.toContain('afternoon');
  });

  it('marks slots rather than removing them, so they can show as passed', () => {
    expect(getSlotsFor(TODAY, at('19:00'), rules)).toHaveLength(3);
    expect(available(getSlotsFor(TODAY, at('19:00'), rules))).toEqual([]);
  });
});

describe('delivery days', () => {
  it('lists today plus maxDaysAhead days', () => {
    const days = getDeliveryDays(at('10:00'), rules);
    expect(days.map((day) => day.date)).toEqual([
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13',
    ]);
    expect(days.map((day) => day.isToday)).toEqual([true, false, false, false]);
  });

  it('offers today before the cutoff', () => {
    expect(getDeliveryDays(at('10:00'), rules)[0]?.available).toBe(true);
  });

  it('drops today after the cutoff but keeps tomorrow', () => {
    const [today, tomorrow] = getDeliveryDays(at('14:00'), rules);
    expect(today?.available).toBe(false);
    expect(tomorrow?.available).toBe(true);
  });

  it('drops today when no slot is left, even before the cutoff', () => {
    const lateCutoff = { ...rules, sameDayCutoff: '23:00' as const };
    expect(getDeliveryDays(at('15:00'), lateCutoff)[0]?.available).toBe(false);
  });

  it('skips closed days', () => {
    const closedSunday = { ...rules, closedDays: ['Su' as const] };
    const days = getDeliveryDays(at('10:00', '2026-11-14'), closedSunday);
    expect(days.map((day) => [day.weekday, day.available])).toEqual([
      ['Sa', true],
      ['Su', false],
      ['Mo', true],
      ['Tu', true],
    ]);
  });
});

describe('isValidDelivery', () => {
  const clock = at('10:00');

  it('accepts a bookable day and slot', () => {
    expect(isValidDelivery(TODAY, 'afternoon', clock, rules)).toBe(true);
    expect(isValidDelivery('2026-11-13', 'morning', clock, rules)).toBe(true);
  });

  it('rejects a slot that has passed', () => {
    expect(isValidDelivery(TODAY, 'morning', clock, rules)).toBe(false);
  });

  it('rejects today after the cutoff', () => {
    expect(isValidDelivery(TODAY, 'evening', at('15:00'), rules)).toBe(false);
  });

  it('rejects days outside the window', () => {
    expect(isValidDelivery('2026-11-09', 'morning', clock, rules)).toBe(false);
    expect(isValidDelivery('2026-11-14', 'morning', clock, rules)).toBe(false);
  });

  it('rejects unknown slots', () => {
    expect(isValidDelivery('2026-11-11', 'midnight', clock, rules)).toBe(false);
  });
});

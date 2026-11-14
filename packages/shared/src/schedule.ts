import { z } from 'zod';
import type { DeliverySettings, DeliveryTimeSlot, TimeOfDay, Weekday } from './delivery';

/*
 * Delivery scheduling, shared so the storefront and the API apply exactly the
 * same rules. Every calculation happens in the shop's time zone, not the
 * visitor's: someone ordering from Paris for Tangier sees Tangier's cutoff and
 * slots. The shop's rules are passed in, so these stay plain, testable functions.
 */

/** The delivery settings that affect scheduling. */
export type DeliveryRules = Pick<
  DeliverySettings,
  'sameDayCutoff' | 'maxDaysAhead' | 'leadTimeMinutes' | 'closedDays' | 'timeSlots'
>;

/** "YYYY-MM-DD" calendar date in the shop's time zone. */
export type IsoDate = string;

export interface ShopClock {
  date: IsoDate;
  /** Minutes since midnight, shop time. */
  minutes: number;
}

export interface DeliveryDay {
  date: IsoDate;
  weekday: Weekday;
  isToday: boolean;
  /** False when closed, or today after the cutoff / with no slot left. */
  available: boolean;
}

export type DeliverySlot = DeliveryTimeSlot & { available: boolean };

const weekdays: Weekday[] = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function toMinutes(time: TimeOfDay): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Current date and time in the shop's time zone. */
export function shopClock(timeZone: string, now: Date = new Date()): ShopClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '00';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

/** Calendar arithmetic on ISO dates (no time zone involved). */
export function addDays(date: IsoDate, days: number): IsoDate {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day! + days)).toISOString().slice(0, 10);
}

export function weekdayOf(date: IsoDate): Weekday {
  const [year, month, day] = date.split('-').map(Number);
  return weekdays[new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay()]!;
}

/** A real calendar date written "YYYY-MM-DD" (rejects "2026-02-30"). */
export const isoDateSchema = z
  .string()
  // One check: zod runs every check, and addDays would throw on a malformed string.
  .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value, 'date');

/** True when an order placed now can still be delivered today. */
export function isSameDayOpen(clock: ShopClock, rules: DeliveryRules): boolean {
  return clock.minutes < toMinutes(rules.sameDayCutoff);
}

/** Time slots for a date; today's slots that start too soon are flagged unavailable. */
export function getSlotsFor(date: IsoDate, clock: ShopClock, rules: DeliveryRules): DeliverySlot[] {
  const earliest = clock.minutes + rules.leadTimeMinutes;
  return rules.timeSlots.map((slot) => ({
    ...slot,
    available: date !== clock.date || toMinutes(slot.start) >= earliest,
  }));
}

/** The selectable delivery days, starting today. */
export function getDeliveryDays(clock: ShopClock, rules: DeliveryRules): DeliveryDay[] {
  const { maxDaysAhead, closedDays } = rules;
  return Array.from({ length: maxDaysAhead + 1 }, (_, offset) => {
    const date = addDays(clock.date, offset);
    const weekday = weekdayOf(date);
    const isToday = offset === 0;
    const open = !closedDays.includes(weekday);
    const todayOk =
      !isToday ||
      (isSameDayOpen(clock, rules) &&
        getSlotsFor(date, clock, rules).some((slot) => slot.available));
    return { date, weekday, isToday, available: open && todayOk };
  });
}

/**
 * Whether a date can be booked, and its slots. A date outside the booking window,
 * on a closed day or today after the cutoff has every slot unavailable.
 */
export function getDeliveryOptions(
  date: IsoDate,
  clock: ShopClock,
  rules: DeliveryRules,
): { available: boolean; slots: DeliverySlot[] } {
  const day = getDeliveryDays(clock, rules).find((candidate) => candidate.date === date);
  const slots = getSlotsFor(date, clock, rules);
  if (!day?.available) {
    return { available: false, slots: slots.map((slot) => ({ ...slot, available: false })) };
  }
  return { available: true, slots };
}

/** Validates a chosen date + slot against the schedule (used before placing an order). */
export function isValidDelivery(
  date: IsoDate,
  slotId: string,
  clock: ShopClock,
  rules: DeliveryRules,
): boolean {
  const day = getDeliveryDays(clock, rules).find((candidate) => candidate.date === date);
  if (!day?.available) return false;
  return getSlotsFor(date, clock, rules).some((slot) => slot.id === slotId && slot.available);
}

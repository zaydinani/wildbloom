import type { DeliveryTimeSlot, SiteConfig, TimeOfDay, Weekday } from '@/config/types';

/*
 * Delivery scheduling. Every calculation happens in the shop's time zone, not
 * the visitor's: someone ordering from Paris for Tangier sees Tangier's cutoff
 * and slots. The shop's rules are passed in, so these stay plain, testable functions.
 */

/** The delivery settings that affect scheduling. */
export type DeliveryRules = Pick<
  SiteConfig['delivery'],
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

/** True when an order placed now can still be delivered today. */
export function isSameDayOpen(clock: ShopClock, rules: DeliveryRules): boolean {
  return clock.minutes < toMinutes(rules.sameDayCutoff);
}

/** Time slots for a date; today's slots that start too soon are flagged unavailable. */
export function getSlotsFor(
  date: IsoDate,
  clock: ShopClock,
  rules: DeliveryRules,
): (DeliveryTimeSlot & { available: boolean })[] {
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

/** Short weekday and day + month separately, for date chips: { weekday: "sam.", dayMonth: "31 oct." }. */
export function formatDayParts(date: IsoDate, intlLocale: string) {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year!, month! - 1, day!));
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intlLocale, { ...options, timeZone: 'UTC' }).format(value);
  return {
    weekday: format({ weekday: 'short' }),
    dayMonth: format({ day: 'numeric', month: 'short' }),
  };
}

/** Localized long date, e.g. "vendredi 31 octobre". */
export function formatDeliveryDate(
  date: IsoDate,
  intlLocale: string,
  style: 'long' | 'short' = 'long',
) {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(intlLocale, {
    weekday: style,
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year!, month! - 1, day!)));
}

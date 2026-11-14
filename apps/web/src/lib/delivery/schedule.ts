/*
 * Delivery scheduling. The rules (cutoff, slots, booking window) live in
 * @wildbloom/shared so the API checks orders with the same code; only the
 * display formatting below is storefront-specific.
 */
export {
  addDays,
  getDeliveryDays,
  getSlotsFor,
  isSameDayOpen,
  isValidDelivery,
  shopClock,
  toMinutes,
  weekdayOf,
} from '@wildbloom/shared';
export type { DeliveryDay, DeliveryRules, IsoDate, ShopClock } from '@wildbloom/shared';

import type { IsoDate } from '@wildbloom/shared';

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

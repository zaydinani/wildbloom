import type { OpeningHours, Weekday } from '@/config/types';
import { intlLocale, type Locale } from '@/i18n/locales';

const weekdayIndex: Record<Weekday, number> = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 };

/** Localized weekday name, e.g. "lun." / "Mon" (short) or "lundi" / "Monday" (long). */
export function weekdayName(
  day: Weekday,
  locale: Locale,
  style: 'short' | 'long' = 'short',
): string {
  // 1 January 2024 was a Monday.
  const date = new Date(Date.UTC(2024, 0, 1 + weekdayIndex[day]));
  return new Intl.DateTimeFormat(intlLocale[locale], { weekday: style, timeZone: 'UTC' }).format(
    date,
  );
}

/** Turns opening hours into display rows: { days: "lun. – sam.", time: "09:00 – 20:00" }. */
export function formatOpeningHours(hours: OpeningHours[], locale: Locale) {
  return hours.map(({ days, opens, closes }) => {
    const first = days[0];
    const last = days[days.length - 1];
    const label =
      !first || !last
        ? ''
        : first === last
          ? weekdayName(first, locale)
          : `${weekdayName(first, locale)} – ${weekdayName(last, locale)}`;
    return { days: label, time: `${opens} – ${closes}` };
  });
}

import type { TimeOfDay } from '@/config/types';
import { intlLocale, type Locale } from '@/i18n/locales';

/** "14:00" → "14 h" (fr) / "2 pm" (en). Minutes are shown only when not :00. */
export function formatTimeOfDay(time: TimeOfDay, locale: Locale): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const date = new Date(Date.UTC(2024, 0, 1, hours, minutes));
  return new Intl.DateTimeFormat(intlLocale[locale], {
    hour: 'numeric',
    minute: minutes ? '2-digit' : undefined,
    hour12: locale === 'en',
    timeZone: 'UTC',
  }).format(date);
}

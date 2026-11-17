import { intlLocale, type Locale } from '@/i18n/locales';

/**
 * Date and time of an instant, in the shop's time zone (not the viewer's):
 * "14 nov. 2026, 16:42".
 */
export function formatDateTime(iso: string, locale: Locale, timeZone: string): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso));
}

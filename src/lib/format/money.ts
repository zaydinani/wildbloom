import type { Money } from '@/config/types';
import { intlLocale, type Locale } from '@/i18n/locales';

/** Formats a price for display: 450.00 MAD → "450 MAD" (fr) / "MAD 450" (en). */
export function formatMoney({ amount, currency }: Money, locale: Locale): string {
  const major = amount / 100;
  return new Intl.NumberFormat(intlLocale[locale], {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);
}

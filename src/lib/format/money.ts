import { siteConfig } from '@/config/site.config';
import type { Money } from '@/config/types';
import { intlLocale, type Locale } from '@/i18n/locales';

/** Formats minor units for display: 45000 → "450 MAD" (fr) / "MAD 450" (en). */
export function formatMoney(amount: Money, locale: Locale): string {
  const major = amount / 100;
  return new Intl.NumberFormat(intlLocale[locale], {
    style: 'currency',
    currency: siteConfig.currency.code,
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);
}

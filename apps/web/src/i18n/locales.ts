/**
 * Supported locales. To add a language:
 * 1. add it to `locales` in packages/shared/src/locale.ts, and its direction here,
 * 2. add src/messages/<locale>.json,
 * 3. add its slugs to `pathnames` in routing.ts,
 * 4. fill in the <locale> key of every `Localized` value (TypeScript will list them).
 */
import type { Locale } from '@wildbloom/shared';

export { defaultLocale, locales } from '@wildbloom/shared';
export type { Locale, Localized } from '@wildbloom/shared';

/** Text direction per locale — ready for RTL languages such as Arabic. */
export const localeDirection: Record<Locale, 'ltr' | 'rtl'> = {
  fr: 'ltr',
  en: 'ltr',
};

/** Language names written in their own language, for the language switcher. */
export const localeLabel: Record<Locale, { short: string; long: string }> = {
  fr: { short: 'FR', long: 'Français' },
  en: { short: 'EN', long: 'English' },
};

/** BCP 47 tags used for Intl formatting (prices, dates) and hreflang. */
export const intlLocale: Record<Locale, string> = {
  fr: 'fr-MA',
  en: 'en-GB',
};

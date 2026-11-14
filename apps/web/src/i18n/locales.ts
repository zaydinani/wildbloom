/**
 * Supported locales. To add a language:
 * 1. add it here (and its direction),
 * 2. add src/messages/<locale>.json,
 * 3. add its slugs to `pathnames` in routing.ts,
 * 4. fill in the <locale> key of every `Localized` value (TypeScript will list them).
 */
export const locales = ['fr', 'en'] as const;
export const defaultLocale = 'fr' satisfies (typeof locales)[number];

export type Locale = (typeof locales)[number];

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

/** A value that exists in every supported locale. */
export type Localized<T = string> = Record<Locale, T>;

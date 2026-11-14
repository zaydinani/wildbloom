import { z } from 'zod';

/**
 * Supported languages. Adding one here makes TypeScript list every `Localized`
 * value that needs a translation, in both the storefront and the API.
 */
export const locales = ['fr', 'en'] as const;
export const defaultLocale = 'fr' satisfies (typeof locales)[number];

export type Locale = (typeof locales)[number];

/** A value that exists in every supported locale. */
export type Localized<T = string> = Record<Locale, T>;

export const localeSchema = z.enum(locales);

/** Text in every supported locale, none of them empty. */
export const localizedSchema = z.object(
  Object.fromEntries(locales.map((locale) => [locale, z.string().min(1)])) as Record<
    Locale,
    z.ZodString
  >,
) satisfies z.ZodType<Localized>;

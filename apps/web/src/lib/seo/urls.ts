import { siteConfig } from '@/config/site.config';
import { defaultLocale, locales, type Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';

export type Href = Parameters<typeof localizedPath>[0];

/** Absolute URL from a path: '/boutique' → 'https://wildbloom.ma/boutique'. */
export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

/** Absolute URL of a route in a locale. */
export function localizedUrl(href: Href, locale: Locale): string {
  return absoluteUrl(localizedPath(href, locale));
}

/** hreflang map for a route: { fr: …, en: …, 'x-default': … }. */
export function alternateUrls(href: Href): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((locale) => [locale, localizedUrl(href, locale)])),
    'x-default': localizedUrl(href, defaultLocale),
  };
}

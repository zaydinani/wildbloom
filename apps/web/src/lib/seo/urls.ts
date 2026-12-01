import { siteConfig } from '@/config/site.config';
import { defaultLocale, locales, type Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';

export type Href = Parameters<typeof localizedPath>[0];

/** One route for every language, or one per language (e.g. a product whose slug differs). */
export type LocalizedHref = Href | { [locale in Locale]: Href };

const isPerLocale = (href: LocalizedHref): href is { [locale in Locale]: Href } =>
  typeof href === 'object' && locales.every((locale) => locale in href);

/** The route of `href` in `locale`. */
export function hrefFor(href: LocalizedHref, locale: Locale): Href {
  return isPerLocale(href) ? href[locale] : href;
}

/** Absolute URL from a path: '/boutique' → 'https://wildbloom.ma/boutique'. */
export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

/** Absolute URL of a route in a locale. */
export function localizedUrl(href: Href, locale: Locale): string {
  return absoluteUrl(localizedPath(href, locale));
}

/** hreflang map for a route: { fr: …, en: …, 'x-default': … }. */
export function alternateUrls(href: LocalizedHref): Record<string, string> {
  return {
    ...Object.fromEntries(
      locales.map((locale) => [locale, localizedUrl(hrefFor(href, locale), locale)]),
    ),
    'x-default': localizedUrl(hrefFor(href, defaultLocale), defaultLocale),
  };
}

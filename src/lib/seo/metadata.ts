import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { siteConfig } from '@/config/site.config';
import { locales, type Locale } from '@/i18n/locales';
import { absoluteUrl, alternateUrls, localizedUrl, type Href } from './urls';

/** Open Graph locale codes. */
const ogLocale: Record<Locale, string> = { fr: 'fr_MA', en: 'en_GB' };

export interface PageMetadataInput {
  locale: Locale;
  /** The route (internal pathname, with params) — used for canonical and hreflang. */
  href: Href;
  title: string;
  description: string;
  /** Social image. Defaults to a generated card with the page title. */
  image?: { url: string; alt: string };
  /** Use `title` as-is instead of the "%s · Wildbloom" template (home page). */
  absoluteTitle?: boolean;
  /** Keep the page out of search results (cart, checkout…). */
  noindex?: boolean;
}

/**
 * Complete metadata for a page: title, description, canonical URL,
 * hreflang alternates, Open Graph, Twitter card and robots.
 */
export async function buildMetadata({
  locale,
  href,
  title,
  description,
  image,
  absoluteTitle = false,
  noindex = false,
}: PageMetadataInput): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta' });
  const url = localizedUrl(href, locale);
  const city = siteConfig.location.city[locale];
  const socialImage = image ?? {
    url: absoluteUrl(`/api/og?title=${encodeURIComponent(title)}&locale=${locale}`),
    alt: title,
  };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    keywords: t('keywords', { city })
      .split(',')
      .map((keyword) => keyword.trim()),
    alternates: { canonical: url, languages: alternateUrls(href) },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      title,
      description,
      url,
      locale: ogLocale[locale],
      alternateLocale: locales.filter((other) => other !== locale).map((other) => ogLocale[other]),
      // Only the generated card has a known size; photos keep their own.
      images: [image ? socialImage : { ...socialImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [socialImage.url],
    },
    robots: noindex ? { index: false, follow: true } : undefined,
  };
}

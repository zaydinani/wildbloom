import type { MetadataRoute } from 'next';
import { locales } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';
import { absoluteUrl } from '@/lib/seo/urls';

/** Private pages, in every language (e.g. /panier and /en/cart). */
const privatePages = ['/cart', '/checkout', '/wishlist', '/styleguide', '/admin'] as const;

/** /robots.txt */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      // /api/og stays reachable: social networks fetch share images from it.
      allow: ['/', '/api/og'],
      disallow: [
        '/api/',
        ...privatePages.flatMap((page) => locales.map((locale) => localizedPath(page, locale))),
      ],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}

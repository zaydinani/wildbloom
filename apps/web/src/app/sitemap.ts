import type { MetadataRoute } from 'next';
import { locales } from '@/i18n/locales';
import { getOccasions, getProducts } from '@/lib/data';
import { productHref } from '@/lib/product';
import { alternateUrls, hrefFor, localizedUrl, type LocalizedHref } from '@/lib/seo/urls';

/** Public, indexable pages. Cart, checkout, wishlist and the styleguide are left out on purpose. */
const staticPages: { href: LocalizedHref; priority: number }[] = [
  { href: '/', priority: 1 },
  { href: '/shop', priority: 0.9 },
  { href: '/occasions', priority: 0.8 },
  { href: '/delivery', priority: 0.7 },
  { href: '/about', priority: 0.5 },
  { href: '/contact', priority: 0.6 },
  { href: '/faq', priority: 0.5 },
];

/** /sitemap.xml — every page in every language, with hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ items: products }, occasions] = await Promise.all([getProducts(), getOccasions()]);

  const entries: { href: LocalizedHref; priority: number; lastModified?: string }[] = [
    ...staticPages,
    ...occasions.map((occasion) => ({
      href: { pathname: '/occasions/[slug]' as const, params: { slug: occasion.slug } },
      priority: 0.8,
    })),
    ...products.map((product) => ({
      // Each language with its own slug.
      href: Object.fromEntries(
        locales.map((locale) => [locale, productHref(product, locale)]),
      ) as LocalizedHref,
      priority: 0.7,
      lastModified: product.createdAt,
    })),
  ];

  return entries.flatMap(({ href, priority, lastModified }) =>
    locales.map((locale) => ({
      url: localizedUrl(hrefFor(href, locale), locale),
      lastModified,
      priority,
      alternates: { languages: alternateUrls(href) },
    })),
  );
}

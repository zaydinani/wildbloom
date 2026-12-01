import { describe, expect, it, vi } from 'vitest';

// The real helper goes through next-intl's router, which needs Next to run.
// A stand-in that shows the locale and slug is enough to check the logic here.
vi.mock('@/i18n/paths', () => ({
  localizedPath: (
    href: string | { pathname: string; params?: { slug?: string } },
    locale: string,
  ) => {
    const route =
      typeof href === 'string' ? href : href.pathname.replace('[slug]', href.params?.slug ?? '');
    return `/${locale}${route}`;
  },
}));
import { productHref, productSlug } from '@/lib/product';
import { alternateUrls, hrefFor } from '@/lib/seo/urls';

describe('product slugs per language', () => {
  const differing = {
    slug: 'brise-de-printemps',
    slugs: { fr: 'brise-de-printemps', en: 'spring-breeze' },
  };

  it('uses the slug of the language asked for, or the only one it has', () => {
    expect(productSlug(differing, 'en')).toBe('spring-breeze');
    expect(productSlug(differing, 'fr')).toBe('brise-de-printemps');
    expect(productSlug({ slug: 'jardin-d-ete' }, 'en')).toBe('jardin-d-ete');
    expect(productHref(differing, 'en')).toEqual({
      pathname: '/shop/[slug]',
      params: { slug: 'spring-breeze' },
    });
  });

  it('builds hreflang alternates with each language’s own address', () => {
    const href = { fr: productHref(differing, 'fr'), en: productHref(differing, 'en') };
    expect(hrefFor(href, 'en')).toEqual(productHref(differing, 'en'));
    const urls = Object.fromEntries(
      Object.entries(alternateUrls(href)).map(([key, url]) => [key, new URL(url).pathname]),
    );
    expect(urls).toEqual({
      fr: '/fr/shop/brise-de-printemps',
      en: '/en/shop/spring-breeze',
      'x-default': '/fr/shop/brise-de-printemps',
    });
    // A plain route keeps working.
    expect(new URL(alternateUrls('/shop').en!).pathname).toBe('/en/shop');
  });
});

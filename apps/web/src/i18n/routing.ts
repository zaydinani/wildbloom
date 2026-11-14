import { defineRouting } from 'next-intl/routing';
import { defaultLocale, locales } from './locales';

/**
 * URL structure. Keys are the internal route paths (matching folders in
 * src/app/[locale]); values are the public, localized URLs.
 * French has no prefix ("/boutique"), English is prefixed ("/en/shop").
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: 'as-needed',
  // Keep French on "/" regardless of the visitor's browser language.
  // Set to true to redirect visitors to their preferred language instead.
  localeDetection: false,
  // hreflang alternates are emitted per page in <head> (lib/seo/metadata.ts).
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/shop': { fr: '/boutique', en: '/shop' },
    '/shop/[slug]': { fr: '/boutique/[slug]', en: '/shop/[slug]' },
    '/occasions': '/occasions',
    '/occasions/[slug]': '/occasions/[slug]',
    '/cart': { fr: '/panier', en: '/cart' },
    '/wishlist': { fr: '/favoris', en: '/wishlist' },
    '/checkout': { fr: '/commande', en: '/checkout' },
    '/checkout/confirmation': { fr: '/commande/confirmation', en: '/checkout/confirmation' },
    '/about': { fr: '/a-propos', en: '/about' },
    '/contact': '/contact',
    '/faq': '/faq',
    '/delivery': { fr: '/livraison', en: '/delivery' },
    '/styleguide': '/styleguide',
  },
});

export type AppPathname = keyof typeof routing.pathnames;

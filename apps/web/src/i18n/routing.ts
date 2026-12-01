import { defineRouting } from 'next-intl/routing';
import { defaultLocale, locales } from './locales';

/**
 * URL structure. Keys are the internal route paths (matching folders in
 * src/app/[locale], route groups left out); values are the public, localized URLs.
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
    // Dashboard: same paths in every language (/admin, /en/admin).
    '/admin': '/admin',
    '/admin/login': '/admin/login',
    '/admin/orders': '/admin/orders',
    '/admin/orders/[id]': '/admin/orders/[id]',
    '/admin/categories/new': '/admin/categories/new',
    '/admin/categories/[id]': '/admin/categories/[id]',
    '/admin/occasions/new': '/admin/occasions/new',
    '/admin/occasions/[id]': '/admin/occasions/[id]',
    '/admin/add-ons/new': '/admin/add-ons/new',
    '/admin/add-ons/[id]': '/admin/add-ons/[id]',
    '/admin/customers/[id]': '/admin/customers/[id]',
    '/admin/products/new': '/admin/products/new',
    '/admin/products/[id]': '/admin/products/[id]',
    '/admin/products': '/admin/products',
    '/admin/categories': '/admin/categories',
    '/admin/occasions': '/admin/occasions',
    '/admin/add-ons': '/admin/add-ons',
    '/admin/delivery': '/admin/delivery',
    '/admin/customers': '/admin/customers',
    '/admin/settings': '/admin/settings',
    '/admin/users': '/admin/users',
  },
});

export type AppPathname = keyof typeof routing.pathnames;

/** Routes without params (no [slug]): the ones a plain href can point to. */
export type StaticPathname = Exclude<AppPathname, `${string}[${string}]${string}`>;

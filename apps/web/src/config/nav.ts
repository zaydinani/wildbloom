import type { AppPathname } from '@/i18n/routing';
import type messages from '@/messages/fr.json';

type NavLabelKey = keyof (typeof messages)['nav'];

/** Routes without params ("/shop", not "/shop/[slug]"). */
type StaticPathname = Exclude<AppPathname, `${string}[${string}`>;

export interface NavItem {
  href: StaticPathname;
  /** Key under "nav" in src/messages/*.json. */
  labelKey: NavLabelKey;
}

/** Main header navigation. Order here is display order. */
export const mainNav: NavItem[] = [
  { href: '/shop', labelKey: 'shop' },
  { href: '/occasions', labelKey: 'occasions' },
  { href: '/delivery', labelKey: 'delivery' },
  { href: '/about', labelKey: 'about' },
  { href: '/contact', labelKey: 'contact' },
];

/** Footer link columns. */
export const footerNav: { titleKey: NavLabelKey; items: NavItem[] }[] = [
  {
    titleKey: 'shopColumn',
    items: [
      { href: '/shop', labelKey: 'shop' },
      { href: '/occasions', labelKey: 'occasions' },
      { href: '/wishlist', labelKey: 'wishlist' },
    ],
  },
  {
    titleKey: 'helpColumn',
    items: [
      { href: '/delivery', labelKey: 'delivery' },
      { href: '/faq', labelKey: 'faq' },
      { href: '/contact', labelKey: 'contact' },
    ],
  },
  {
    titleKey: 'aboutColumn',
    items: [{ href: '/about', labelKey: 'about' }],
  },
];

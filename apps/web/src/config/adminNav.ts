import type { Role } from '@wildbloom/shared';
import type { IconName } from '@/components/ui';
import type { StaticPathname } from '@/i18n/routing';
import type messages from '@/messages/fr.json';

/** A section's label key under "admin.nav". */
export type AdminSectionKey = Exclude<
  keyof (typeof messages)['admin']['nav'],
  'label' | 'viewShop'
>;

export type AdminNavItem = {
  key: AdminSectionKey;
  href: StaticPathname;
  icon: IconName;
  /** Lowest role allowed. STAFF items are open to everyone; OWNER items only to owners. */
  role: Role;
};

/** The dashboard's sections, in sidebar order. */
export const adminNav: AdminNavItem[] = [
  { key: 'overview', href: '/admin', icon: 'grid', role: 'STAFF' },
  { key: 'orders', href: '/admin/orders', icon: 'bag', role: 'STAFF' },
  { key: 'products', href: '/admin/products', icon: 'flower', role: 'STAFF' },
  { key: 'categories', href: '/admin/categories', icon: 'tag', role: 'STAFF' },
  { key: 'occasions', href: '/admin/occasions', icon: 'gift', role: 'STAFF' },
  { key: 'addOns', href: '/admin/add-ons', icon: 'plus', role: 'STAFF' },
  { key: 'delivery', href: '/admin/delivery', icon: 'truck', role: 'OWNER' },
  { key: 'customers', href: '/admin/customers', icon: 'user', role: 'STAFF' },
  { key: 'settings', href: '/admin/settings', icon: 'settings', role: 'OWNER' },
  { key: 'users', href: '/admin/users', icon: 'users', role: 'OWNER' },
];

'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from '@/components/ui';
import { Link, usePathname } from '@/i18n/navigation';
import type { StaticPathname } from '@/i18n/routing';
import styles from './Sidebar.module.scss';

export type SidebarItem = {
  href: StaticPathname;
  label: string;
  icon: IconName;
};

export type SidebarProps = {
  /** Accessible name of the navigation. */
  label: string;
  items: SidebarItem[];
  /** Brand at the top (logo). */
  brand?: ReactNode;
  /** Pinned to the bottom (e.g. a link back to the shop). */
  footer?: ReactNode;
  /** Called after a link is chosen, e.g. to close the mobile drawer. */
  onNavigate?: () => void;
};

/** True for the section's own page and the pages under it (/admin/orders/123). */
function isActive(pathname: string, href: StaticPathname) {
  return pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`));
}

/** Dashboard navigation: one link per section, the current one highlighted. */
export function Sidebar({ label, items, brand, footer, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className={styles.sidebar}>
      {brand && <div className={styles.sidebarBrand}>{brand}</div>}
      <nav aria-label={label} className={styles.sidebarNav}>
        <ul className={styles.sidebarList}>
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={clsx(styles.sidebarLink, active && styles.sidebarLinkIsActive)}
                  aria-current={active ? 'page' : undefined}
                  onClick={onNavigate}
                >
                  <Icon name={item.icon} size="sm" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {footer && <div className={styles.sidebarFooter}>{footer}</div>}
    </div>
  );
}

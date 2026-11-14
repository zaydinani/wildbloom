'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import type { NavItem } from '@/config/nav';
import { Link, usePathname } from '@/i18n/navigation';
import styles from '../Header/Header.module.scss';

export type HeaderNavLinkProps = {
  href: NavItem['href'];
  className?: string;
  onClick?: () => void;
  children: ReactNode;
};

/** Link that marks itself as current. Only this needs the browser's pathname. */
export function HeaderNavLink({ href, className, onClick, children }: HeaderNavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={clsx(className, active && styles.headerNavLinkIsActive)}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

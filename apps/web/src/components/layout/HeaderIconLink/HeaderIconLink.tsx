'use client';

import { Icon, iconButtonStyles, type IconName } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import styles from '../Header/Header.module.scss';

export type HeaderIconLinkProps = {
  href: '/wishlist' | '/cart';
  icon: IconName;
  label: string;
  /** Shown as a badge when above zero. */
  count: number;
  /** When set, a plain click runs this (e.g. opens a drawer) instead of following the link. */
  onOpen?: () => void;
};

/** Icon link with a count badge, for the wishlist and the cart. */
export function HeaderIconLink({ href, icon, label, count, onOpen }: HeaderIconLinkProps) {
  return (
    <Link
      href={href}
      className={iconButtonStyles()}
      aria-label={label}
      aria-haspopup={onOpen ? 'dialog' : undefined}
      onClick={(event) => {
        // Keep the link for no-JS / new-tab use; open the drawer on a plain click.
        if (!onOpen || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onOpen();
      }}
    >
      <Icon name={icon} />
      {count > 0 && <span className={styles.headerCount}>{count}</span>}
    </Link>
  );
}

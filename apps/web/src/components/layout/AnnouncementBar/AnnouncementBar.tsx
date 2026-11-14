import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui';
import styles from './AnnouncementBar.module.scss';

export type AnnouncementBarProps = {
  children: ReactNode;
  /** Name of the region, for screen readers. */
  label: string;
  icon?: IconName;
};

/** Thin strip above the header for a single short message (delivery promise, promo…). */
export function AnnouncementBar({ children, label, icon = 'truck' }: AnnouncementBarProps) {
  return (
    <aside className={styles.announcementBar} aria-label={label}>
      <Icon name={icon} size="sm" />
      <p>{children}</p>
    </aside>
  );
}

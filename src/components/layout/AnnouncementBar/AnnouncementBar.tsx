import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui';
import styles from './AnnouncementBar.module.scss';

export interface AnnouncementBarProps {
  children: ReactNode;
  icon?: IconName;
}

/** Thin strip above the header for a single short message (delivery promise, promo…). */
export function AnnouncementBar({ children, icon = 'truck' }: AnnouncementBarProps) {
  return (
    <div className={styles.announcementBar}>
      <Icon name={icon} size="sm" />
      <p>{children}</p>
    </div>
  );
}

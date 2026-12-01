import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from '@/components/ui';
import styles from './StatCard.module.scss';

export type StatCardProps = {
  label: ReactNode;
  value: ReactNode;
  /** A line under the value, e.g. "to confirm". */
  hint?: ReactNode;
  icon?: IconName;
  /** Draws attention (e.g. orders waiting for confirmation). */
  highlight?: boolean;
  className?: string;
};

/** One number on the overview page, with its label. */
export function StatCard({
  label,
  value,
  hint,
  icon,
  highlight = false,
  className,
}: StatCardProps) {
  return (
    <div className={clsx(styles.statCard, highlight && styles.statCardIsHighlighted, className)}>
      <p className={styles.statCardLabel}>
        {icon && <Icon name={icon} size="sm" />}
        {label}
      </p>
      <p className={styles.statCardValue}>{value}</p>
      {hint && <p className={styles.statCardHint}>{hint}</p>}
    </div>
  );
}

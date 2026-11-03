import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '../Icon';
import styles from './Alert.module.css';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps {
  variant?: AlertVariant;
  title?: ReactNode;
  children?: ReactNode;
  /** Announce immediately (errors). Defaults to true for `danger`. */
  assertive?: boolean;
  className?: string;
}

const icons: Record<AlertVariant, IconName> = {
  info: 'info',
  success: 'checkCircle',
  warning: 'alert',
  danger: 'alert',
};

/** Inline message box for notices and errors. */
export function Alert({ variant = 'info', title, children, assertive, className }: AlertProps) {
  const isAssertive = assertive ?? variant === 'danger';
  return (
    <div
      className={cn(styles.root, styles[variant], className)}
      role={isAssertive ? 'alert' : 'status'}
    >
      <Icon name={icons[variant]} className={styles.icon} />
      <div className={styles.content}>
        {title && <p className={styles.title}>{title}</p>}
        {children && <div className={styles.body}>{children}</div>}
      </div>
    </div>
  );
}

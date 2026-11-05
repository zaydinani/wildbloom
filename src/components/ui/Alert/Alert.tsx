import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '../Icon';
import styles from './Alert.module.scss';

const variantClass = {
  info: undefined,
  success: styles.alertVariantSuccess,
  warning: styles.alertVariantWarning,
  danger: styles.alertVariantDanger,
};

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
      className={cn(styles.alert, variantClass[variant], className)}
      role={isAssertive ? 'alert' : 'status'}
    >
      <Icon name={icons[variant]} className={styles.alertIcon} />
      <div className={styles.alertContent}>
        {title && <p className={styles.alertTitle}>{title}</p>}
        {children && <div className={styles.alertBody}>{children}</div>}
      </div>
    </div>
  );
}

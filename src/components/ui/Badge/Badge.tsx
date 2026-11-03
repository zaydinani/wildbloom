import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '../Icon';
import styles from './Badge.module.css';

export type BadgeVariant =
  'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  /** `soft` = tinted background, `solid` = filled. */
  tone?: 'soft' | 'solid';
  iconStart?: IconName;
  className?: string;
}

/** Small status label: "Nouveau", "Épuisé", "-15 %"… */
export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  tone = 'soft',
  iconStart,
  className,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(styles.root, styles[variant], styles[tone], styles[size], className)}
      {...rest}
    >
      {iconStart && <Icon name={iconStart} size="sm" />}
      {children}
    </span>
  );
}

import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '../Icon';
import styles from './Badge.module.scss';

const variantClass = {
  danger: styles.badgeVariantDanger,
  info: styles.badgeVariantInfo,
  neutral: styles.badgeVariantNeutral,
  primary: styles.badgeVariantPrimary,
  secondary: styles.badgeVariantSecondary,
  success: styles.badgeVariantSuccess,
  warning: styles.badgeVariantWarning,
};

const toneClass = {
  soft: styles.badgeToneSoft,
  solid: styles.badgeToneSolid,
};

const sizeClass = {
  sm: styles.badgeSizeSm,
  md: styles.badgeSizeMd,
};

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
      className={cn(
        styles.badge,
        variantClass[variant],
        toneClass[tone],
        sizeClass[size],
        className,
      )}
      {...rest}
    >
      {iconStart && <Icon name={iconStart} size="sm" />}
      {children}
    </span>
  );
}

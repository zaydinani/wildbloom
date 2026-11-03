import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '../Icon';
import styles from './IconButton.module.css';

export type IconButtonVariant = 'solid' | 'outline' | 'ghost';
export type IconButtonSize = 'sm' | 'md' | 'lg';

/**
 * IconButton classes, for links that should look like one:
 * `<Link className={iconButtonStyles()} aria-label="…"><Icon name="heart" /></Link>`.
 */
export function iconButtonStyles({
  variant = 'ghost',
  size = 'md',
  className,
}: { variant?: IconButtonVariant; size?: IconButtonSize; className?: string } = {}): string {
  return cn(styles.root, styles[variant], styles[size], className);
}

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  icon: IconName;
  /** Accessible name — required, since there is no visible text. */
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  className?: string;
}

/** Round button containing only an icon (close, menu, wishlist, quantity…). */
export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={iconButtonStyles({ variant, size, className })}
      {...rest}
    >
      <Icon name={icon} size={size === 'lg' ? 'lg' : 'md'} />
    </button>
  );
}

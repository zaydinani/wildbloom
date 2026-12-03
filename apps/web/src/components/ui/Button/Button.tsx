import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from '../Icon';
import { Spinner } from '../Spinner';
import styles from './Button.module.scss';

const variantClass = {
  primary: styles.buttonVariantPrimary,
  secondary: styles.buttonVariantSecondary,
  outline: styles.buttonVariantOutline,
  ghost: styles.buttonVariantGhost,
  link: styles.buttonVariantLink,
  danger: styles.buttonVariantDanger,
  outlineInverse: styles.buttonVariantOutlineInverse,
};

const sizeClass = {
  sm: styles.buttonSizeSm,
  md: styles.buttonSizeMd,
  lg: styles.buttonSizeLg,
};

/**
 * `danger` is for destructive confirmations (cancel an order, delete);
 * `outlineInverse` is the outline button on dark sections (home hero).
 */
export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'ghost' | 'link' | 'danger' | 'outlineInverse';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Button classes, for elements that should look like a button but aren't one —
 * typically a locale-aware `<Link>`: `<Link className={buttonStyles({ variant: 'outline' })}>`.
 */
export function buttonStyles({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return clsx(
    styles.button,
    variantClass[variant],
    sizeClass[size],
    fullWidth && styles.buttonIsFullWidth,
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  Omit<ButtonStyleOptions, 'className'> & {
    children: ReactNode;
    /** Icon before the label (start side, so it flips in RTL). */
    iconStart?: IconName;
    /** Icon after the label. */
    iconEnd?: IconName;
    /** Shows a spinner, disables the button and sets aria-busy. */
    loading?: boolean;
    className?: string;
  };

/** Primary action control. Use `buttonStyles()` to style links the same way. */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  iconStart,
  iconEnd,
  loading = false,
  disabled,
  type = 'button',
  className,
  ...rest
}: ButtonProps) {
  const iconSize = size === 'lg' ? 'md' : 'sm';

  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size="sm" /> : iconStart && <Icon name={iconStart} size={iconSize} />}
      <span className={styles.buttonLabel}>{children}</span>
      {iconEnd && !loading && <Icon name={iconEnd} size={iconSize} />}
    </button>
  );
}

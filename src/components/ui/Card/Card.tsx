import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import styles from './Card.module.scss';

const variantClass = {
  outlined: styles.cardVariantOutlined,
  elevated: styles.cardVariantElevated,
  flat: styles.cardVariantFlat,
};

const paddingClass = {
  none: styles.cardPaddingNone,
  sm: styles.cardPaddingSm,
  md: styles.cardPaddingMd,
  lg: styles.cardPaddingLg,
};

export type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  /** Element to render: `article` for standalone items, `div` otherwise. */
  as?: ElementType;
  variant?: 'outlined' | 'elevated' | 'flat';
  /** Inner padding. Use `none` when the card starts with full-bleed media. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Adds hover lift. Put a link inside; the card itself is not focusable. */
  interactive?: boolean;
  className?: string;
};

/**
 * Surface container. Compose freely: media on top (padding="none"),
 * content in a padded child, actions at the bottom.
 */
export function Card({
  children,
  as: Component = 'div',
  variant = 'outlined',
  padding = 'md',
  interactive = false,
  className,
  ...rest
}: CardProps) {
  return (
    <Component
      className={clsx(
        styles.card,
        variantClass[variant],
        paddingClass[padding],
        interactive && styles.cardIsInteractive,
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

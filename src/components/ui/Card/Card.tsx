import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  /** Element to render: `article` for standalone items, `div` otherwise. */
  as?: ElementType;
  variant?: 'outlined' | 'elevated' | 'flat';
  /** Inner padding. Use `none` when the card starts with full-bleed media. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Adds hover lift. Put a link inside; the card itself is not focusable. */
  interactive?: boolean;
  className?: string;
}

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
      className={cn(
        styles.root,
        styles[variant],
        styles[`padding-${padding}`],
        interactive && styles.interactive,
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

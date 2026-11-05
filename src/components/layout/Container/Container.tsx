import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './Container.module.scss';

const sizeClass = {
  sm: styles.containerSizeSm,
  md: styles.containerSizeMd,
  lg: styles.containerSizeLg,
  xl: styles.containerSizeXl,
};

export interface ContainerProps {
  children: ReactNode;
  /** Max width: sm 640px, md 960px, lg 1200px, xl 1400px. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  as?: ElementType;
  className?: string;
}

/** Centers content and applies the page gutter. */
export function Container({
  children,
  size = 'lg',
  as: Component = 'div',
  className,
}: ContainerProps) {
  return (
    <Component className={cn(styles.container, sizeClass[size], className)}>{children}</Component>
  );
}

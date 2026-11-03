import type { ElementType, ReactNode } from 'react';
import styles from './VisuallyHidden.module.css';

export interface VisuallyHiddenProps {
  children: ReactNode;
  /** Element to render. Defaults to `span`. */
  as?: ElementType;
}

/** Hides content visually while keeping it available to screen readers. */
export function VisuallyHidden({ children, as: Component = 'span' }: VisuallyHiddenProps) {
  return <Component className={styles.root}>{children}</Component>;
}

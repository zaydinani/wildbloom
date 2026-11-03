import { cn } from '@/lib/utils/cn';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './Spinner.module.css';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  /** Announced to screen readers. Omit when a parent already announces the busy state. */
  label?: string;
  className?: string;
}

/** Circular loading indicator that inherits the current text color. */
export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <span className={cn(styles.root, styles[size], className)} role={label ? 'status' : undefined}>
      <span className={styles.ring} aria-hidden="true" />
      {label && <VisuallyHidden>{label}</VisuallyHidden>}
    </span>
  );
}

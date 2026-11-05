import type { ReactNode } from 'react';
import styles from './SkipLink.module.scss';

export interface SkipLinkProps {
  /** id of the main content, with the leading "#". */
  href?: string;
  children: ReactNode;
}

/** "Skip to content" link, visible only when focused with the keyboard. */
export function SkipLink({ href = '#main', children }: SkipLinkProps) {
  return (
    <a href={href} className={styles.skipLink}>
      {children}
    </a>
  );
}

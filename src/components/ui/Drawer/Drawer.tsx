'use client';

import { useId, type ReactNode } from 'react';
import { useDialog } from '@/lib/hooks/useDialog';
import { cn } from '@/lib/utils/cn';
import { IconButton } from '../IconButton';
import styles from './Drawer.module.css';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  /** Pinned to the bottom (totals, checkout button…). */
  footer?: ReactNode;
  /** Edge the drawer slides from. Logical, so it flips in RTL. */
  side?: 'start' | 'end';
  size?: 'sm' | 'md' | 'lg';
  /** Accessible label of the close button (translated). */
  closeLabel: string;
  className?: string;
}

/** Full-height side panel (cart, mobile menu, filters) built on native <dialog>. */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'end',
  size = 'md',
  closeLabel,
  className,
}: DrawerProps) {
  const { ref, onBackdropClick } = useDialog(open, onClose);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      className={cn(styles.dialog, styles[side], styles[size], className)}
      aria-labelledby={titleId}
      onClick={onBackdropClick}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <IconButton icon="close" label={closeLabel} size="sm" onClick={onClose} />
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </dialog>
  );
}

'use client';

import { useId, type ReactNode } from 'react';
import { useDialog } from '@/lib/hooks/useDialog';
import { cn } from '@/lib/utils/cn';
import { IconButton } from '../IconButton';
import styles from './Modal.module.css';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Optional text under the title, linked via aria-describedby. */
  description?: ReactNode;
  children?: ReactNode;
  /** Actions row (buttons) pinned to the bottom. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Accessible label of the close button (translated). */
  closeLabel: string;
  className?: string;
}

/**
 * Centered dialog built on native <dialog>: focus is trapped inside,
 * Escape and backdrop click close it, focus returns to the trigger.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeLabel,
  className,
}: ModalProps) {
  const { ref, onBackdropClick } = useDialog(open, onClose);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <dialog
      ref={ref}
      className={cn(styles.dialog, styles[size], className)}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClick={onBackdropClick}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className={styles.description}>
                {description}
              </p>
            )}
          </div>
          <IconButton icon="close" label={closeLabel} size="sm" onClick={onClose} />
        </header>
        {children && <div className={styles.body}>{children}</div>}
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </dialog>
  );
}

'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '../Icon';
import { IconButton } from '../IconButton';
import styles from './Toast.module.scss';

const variantClass = {
  success: styles.toastVariantSuccess,
  error: styles.toastVariantError,
  info: styles.toastVariantInfo,
  warning: styles.toastVariantWarning,
};

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastData {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  variant?: ToastVariant;
  /** Optional action, e.g. "Voir le panier". */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before auto-dismiss. `0` keeps it until dismissed. Default 4000. */
  duration?: number;
}

export interface ToastProps extends ToastData {
  onDismiss: (id: string) => void;
  dismissLabel: string;
}

const variantIcon: Record<ToastVariant, IconName> = {
  success: 'checkCircle',
  error: 'alert',
  info: 'info',
  warning: 'alert',
};

/** A single notification. Rendered by `ToastProvider`; use `useToast()` to show one. */
export function Toast({
  id,
  title,
  description,
  variant = 'info',
  action,
  duration = 4000,
  onDismiss,
  dismissLabel,
}: ToastProps) {
  const remaining = useRef(duration);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pause = () => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    remaining.current -= Date.now() - startedAt.current;
  };

  const resume = () => {
    if (duration === 0 || timer.current) return;
    startedAt.current = Date.now();
    timer.current = setTimeout(() => onDismiss(id), Math.max(remaining.current, 1000));
  };

  useEffect(() => {
    resume();
    return () => clearTimeout(timer.current);
    // Start once on mount; pause/resume handle the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <li
      className={cn(styles.toast, variantClass[variant])}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <Icon name={variantIcon[variant]} className={styles.toastIcon} />
      <div className={styles.toastContent}>
        <p className={styles.toastTitle}>{title}</p>
        {description && <p className={styles.toastDescription}>{description}</p>}
        {action && (
          <button
            type="button"
            className={styles.toastAction}
            onClick={() => {
              action.onClick();
              onDismiss(id);
            }}
          >
            {action.label}
          </button>
        )}
      </div>
      <IconButton icon="close" label={dismissLabel} size="sm" onClick={() => onDismiss(id)} />
    </li>
  );
}

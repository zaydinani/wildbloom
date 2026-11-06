'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Toast, type ToastData } from '../Toast';
import styles from '../Toast/Toast.module.scss';

export type ToastOptions = Omit<ToastData, 'id'>;

interface ToastContextValue {
  /** Shows a toast and returns its id. */
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export type ToastProviderProps = {
  children: ReactNode;
  /** Accessible name of the notifications region (translated). */
  regionLabel: string;
  /** Accessible label of each toast's close button (translated). */
  dismissLabel: string;
  /** Oldest toasts are dropped beyond this number. */
  maxVisible?: number;
};

/** Holds the toast queue and renders the live region. Mount once, near the root. */
export function ToastProvider({
  children,
  regionLabel,
  dismissLabel,
  maxVisible = 3,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    (options: ToastOptions) => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { ...options, id }].slice(-maxVisible));
      return id;
    },
    [maxVisible],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <section aria-label={regionLabel} className={styles.toastRegion}>
        <ol className={styles.toastViewport} aria-live="polite" aria-relevant="additions">
          {toasts.map((data) => (
            <Toast key={data.id} {...data} onDismiss={dismiss} dismissLabel={dismissLabel} />
          ))}
        </ol>
      </section>
    </ToastContext.Provider>
  );
}

/** `const { toast } = useToast(); toast({ title: '…', variant: 'success' })` */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>.');
  return context;
}

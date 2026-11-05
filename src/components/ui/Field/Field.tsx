import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './Field.module.scss';

export interface FieldProps {
  /** id of the control inside; the label points to it. */
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  /** Error message. When set, the control should be marked aria-invalid. */
  error?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/** ids for a control's hint and error, to wire up aria-describedby. */
export function fieldDescriptionIds(id: string, hint?: ReactNode, error?: ReactNode) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return { hintId, errorId, describedBy };
}

/** Label + control + hint + error layout shared by Input, Textarea and Select. */
export function Field({ id, label, hint, error, required, children, className }: FieldProps) {
  const { hintId, errorId } = fieldDescriptionIds(id, hint, error);

  return (
    <div className={cn(styles.field, className)}>
      {label && (
        <label htmlFor={id} className={styles.fieldLabel}>
          {label}
          {required && (
            <span className={styles.fieldRequired} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error && (
        <p id={errorId} className={styles.fieldError}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.fieldHint}>
          {hint}
        </p>
      )}
    </div>
  );
}

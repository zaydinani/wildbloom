import type { ReactNode } from 'react';
import clsx from 'clsx';
import styles from './FormField.module.scss';

export type FormFieldProps = {
  /** The group's name (a legend, read out before each control inside). */
  legend: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  /** Lays the controls out side by side when there is room (checkbox lists). */
  layout?: 'stack' | 'grid';
  className?: string;
};

const layoutClass = {
  stack: styles.formFieldControlsStack,
  grid: styles.formFieldControlsGrid,
};

/**
 * A group of related controls (checkboxes, a size row…) with one legend, hint
 * and error. Single inputs use the ui Input/Textarea, which have their own label.
 */
export function FormField({
  legend,
  hint,
  error,
  children,
  layout = 'stack',
  className,
}: FormFieldProps) {
  return (
    <fieldset className={clsx(styles.formField, className)} aria-invalid={error ? true : undefined}>
      <legend className={styles.formFieldLegend}>{legend}</legend>
      {hint && <p className={styles.formFieldHint}>{hint}</p>}
      <div className={layoutClass[layout]}>{children}</div>
      {error && (
        <p className={styles.formFieldError} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

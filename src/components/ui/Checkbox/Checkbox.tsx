import { useId, type ComponentProps, type ReactNode } from 'react';
import clsx from 'clsx';
import { fieldDescriptionIds } from '../Field';
import { Icon } from '../Icon';
import styles from './Checkbox.module.scss';

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'size'> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
};

/** Checkbox with a custom box; the native input stays in place for accessibility. */
export function Checkbox({ id, label, hint, error, className, ...rest }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const { hintId, errorId, describedBy } = fieldDescriptionIds(inputId, hint, error);

  return (
    <div className={clsx(styles.checkbox, className)}>
      <label htmlFor={inputId} className={styles.checkboxRow}>
        <span className={styles.checkboxControl}>
          <input
            id={inputId}
            type="checkbox"
            className={styles.checkboxInput}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            {...rest}
          />
          <span className={styles.checkboxBox} />
          <Icon name="check" size="sm" className={styles.checkboxCheck} />
        </span>
        <span className={styles.checkboxLabel}>{label}</span>
      </label>
      {error && (
        <p id={errorId} className={styles.checkboxError}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.checkboxHint}>
          {hint}
        </p>
      )}
    </div>
  );
}

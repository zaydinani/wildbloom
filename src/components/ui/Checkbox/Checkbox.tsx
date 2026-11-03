import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { fieldDescriptionIds } from '../Field';
import { Icon } from '../Icon';
import styles from './Checkbox.module.css';

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'size'> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
}

/** Checkbox with a custom box; the native input stays in place for accessibility. */
export function Checkbox({ id, label, hint, error, className, ...rest }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const { hintId, errorId, describedBy } = fieldDescriptionIds(inputId, hint, error);

  return (
    <div className={cn(styles.root, className)}>
      <label htmlFor={inputId} className={styles.row}>
        <span className={styles.control}>
          <input
            id={inputId}
            type="checkbox"
            className={styles.input}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            {...rest}
          />
          <Icon name="check" size="sm" className={styles.check} />
        </span>
        <span className={styles.label}>{label}</span>
      </label>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

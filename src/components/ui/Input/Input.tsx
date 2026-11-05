import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Field, fieldDescriptionIds } from '../Field';
import control from '../Field/control.module.scss';
import { Icon, type IconName } from '../Icon';
import styles from './Input.module.scss';

const sizeClass = {
  sm: control.fieldControlSizeSm,
  md: control.fieldControlSizeMd,
  lg: control.fieldControlSizeLg,
};

export interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Decorative icon at the start of the field. */
  iconStart?: IconName;
  /** Applied to the wrapper. */
  className?: string;
}

/** Text input with label, hint and error message. */
export function Input({
  id,
  label,
  hint,
  error,
  size = 'md',
  iconStart,
  required,
  className,
  ...rest
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const { describedBy } = fieldDescriptionIds(inputId, hint, error);

  return (
    <Field
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <div className={styles.inputField}>
        {iconStart && <Icon name={iconStart} size="sm" className={styles.inputIcon} />}
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(control.fieldControl, sizeClass[size], iconStart && styles.inputHasIcon)}
          {...rest}
        />
      </div>
    </Field>
  );
}

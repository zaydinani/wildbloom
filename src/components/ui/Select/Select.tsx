import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Field, fieldDescriptionIds } from '../Field';
import control from '../Field/control.module.scss';
import { Icon } from '../Icon';
import styles from './Select.module.scss';

const sizeClass = {
  sm: control.fieldControlSizeSm,
  md: control.fieldControlSizeMd,
  lg: control.fieldControlSizeLg,
};

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<ComponentProps<'select'>, 'size'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Options to render. Alternatively pass <option> elements as children. */
  options?: SelectOption[];
  /** Empty first option shown until the user picks one. */
  placeholder?: string;
  /** Applied to the wrapper. */
  className?: string;
}

/** Native select, styled. Native keeps keyboard and mobile pickers working everywhere. */
export function Select({
  id,
  label,
  hint,
  error,
  size = 'md',
  options,
  placeholder,
  required,
  children,
  className,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const { describedBy } = fieldDescriptionIds(selectId, hint, error);

  return (
    <Field
      id={selectId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <div className={styles.selectField}>
        <select
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(control.fieldControl, sizeClass[size], styles.select)}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options?.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
          {children}
        </select>
        <Icon name="chevronDown" size="sm" className={styles.selectChevron} />
      </div>
    </Field>
  );
}

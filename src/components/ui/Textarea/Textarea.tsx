'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Field, fieldDescriptionIds } from '../Field';
import control from '../Field/control.module.scss';
import styles from './Textarea.module.scss';

export interface TextareaProps extends ComponentProps<'textarea'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Shows "used/max" under the field. Requires `maxLength`. */
  showCount?: boolean;
  /** Applied to the wrapper. */
  className?: string;
}

/** Multi-line text input (gift messages, delivery notes). */
export function Textarea({
  id,
  label,
  hint,
  error,
  showCount = false,
  maxLength,
  required,
  rows = 4,
  value,
  defaultValue,
  onChange,
  className,
  ...rest
}: TextareaProps) {
  const autoId = useId();
  const textareaId = id ?? autoId;
  const { describedBy } = fieldDescriptionIds(textareaId, hint, error);
  const [uncontrolledLength, setUncontrolledLength] = useState(String(defaultValue ?? '').length);
  const length = value !== undefined ? String(value).length : uncontrolledLength;

  return (
    <Field
      id={textareaId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          setUncontrolledLength(event.target.value.length);
          onChange?.(event);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(control.fieldControl, styles.textarea)}
        {...rest}
      />
      {showCount && maxLength !== undefined && (
        <span className={styles.textareaCount} aria-hidden="true">
          {length}/{maxLength}
        </span>
      )}
    </Field>
  );
}

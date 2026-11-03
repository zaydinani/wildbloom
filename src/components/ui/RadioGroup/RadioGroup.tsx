'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { Radio, type RadioVariant } from '../Radio';
import styles from './RadioGroup.module.css';

export interface RadioGroupOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  /** Shared `name` of the inputs. Generated when omitted. */
  name?: string;
  legend: ReactNode;
  /** Hide the legend visually (it stays available to screen readers). */
  hideLegend?: boolean;
  options: RadioGroupOption[];
  /** Controlled value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: RadioVariant;
  orientation?: 'vertical' | 'horizontal';
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/** A labelled set of radio options in a fieldset. */
export function RadioGroup({
  name,
  legend,
  hideLegend = false,
  options,
  value,
  defaultValue,
  onValueChange,
  variant = 'default',
  orientation = 'vertical',
  error,
  required,
  disabled,
  className,
}: RadioGroupProps) {
  const autoId = useId();
  const groupName = name ?? autoId;
  const errorId = error ? `${autoId}-error` : undefined;

  return (
    <fieldset
      className={cn(styles.root, className)}
      disabled={disabled}
      aria-describedby={errorId}
      aria-invalid={error ? true : undefined}
    >
      <legend className={cn(styles.legend, hideLegend && styles.legendHidden)}>
        {legend}
        {required && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
      </legend>
      <div className={cn(styles.options, styles[orientation], variant === 'card' && styles.cards)}>
        {options.map((option) => (
          <Radio
            key={option.value}
            name={groupName}
            value={option.value}
            label={option.label}
            description={option.description}
            disabled={option.disabled}
            variant={variant}
            required={required}
            {...(value !== undefined
              ? { checked: value === option.value }
              : { defaultChecked: defaultValue === option.value })}
            onChange={(event) => onValueChange?.(event.target.value)}
          />
        ))}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

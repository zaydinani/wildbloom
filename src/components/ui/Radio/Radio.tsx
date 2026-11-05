import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import styles from './Radio.module.scss';

const variantClass = {
  default: undefined,
  card: styles.radioVariantCard,
};

export type RadioVariant = 'default' | 'card';

export interface RadioProps extends Omit<ComponentProps<'input'>, 'type' | 'size'> {
  label: ReactNode;
  /** Secondary line under the label (e.g. a price or time range). */
  description?: ReactNode;
  /** `card` renders a bordered, selectable tile — good for sizes and time slots. */
  variant?: RadioVariant;
  className?: string;
}

/** Single radio option. Usually rendered through `RadioGroup`. */
export function Radio({
  id,
  label,
  description,
  variant = 'default',
  className,
  ...rest
}: RadioProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <label htmlFor={inputId} className={cn(styles.radio, variantClass[variant], className)}>
      <input id={inputId} type="radio" className={styles.radioInput} {...rest} />
      <span className={styles.radioText}>
        <span className={styles.radioLabel}>{label}</span>
        {description && <span className={styles.radioDescription}>{description}</span>}
      </span>
    </label>
  );
}

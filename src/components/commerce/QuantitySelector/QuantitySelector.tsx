'use client';

import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { IconButton } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import styles from './QuantitySelector.module.css';

export interface QuantitySelectorProps {
  value: number;
  onChange: (quantity: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  /** Visible label above the control. Omit to keep it screen-reader only. */
  showLabel?: boolean;
  className?: string;
}

/** − [n] + stepper. The number can also be typed. */
export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 99,
  size = 'md',
  showLabel = false,
  className,
}: QuantitySelectorProps) {
  const t = useTranslations('product');
  const inputId = useId();
  const clamp = (quantity: number) => Math.min(max, Math.max(min, quantity));

  return (
    <div className={cn(styles.root, className)}>
      <label htmlFor={inputId} className={showLabel ? styles.label : styles.srOnly}>
        {t('quantity')}
      </label>
      <div className={cn(styles.control, styles[size])}>
        <IconButton
          icon="minus"
          label={t('decrease')}
          size="sm"
          disabled={value <= min}
          onClick={() => onChange(clamp(value - 1))}
        />
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10);
            if (!Number.isNaN(parsed)) onChange(clamp(parsed));
          }}
          className={styles.input}
        />
        <IconButton
          icon="plus"
          label={t('increase')}
          size="sm"
          disabled={value >= max}
          onClick={() => onChange(clamp(value + 1))}
        />
      </div>
    </div>
  );
}

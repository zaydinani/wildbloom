'use client';

import { useLocale, useTranslations } from 'next-intl';
import { RadioGroup } from '@/components/ui';
import type { ProductVariant, VariantSize } from '@/lib/data/types';
import { formatMoney } from '@/lib/format/money';

export interface VariantPickerProps {
  variants: ProductVariant[];
  value: VariantSize;
  onChange: (size: VariantSize) => void;
  className?: string;
}

/** Size tiles (Classique / Deluxe / Grand) showing each size's price and details. */
export function VariantPicker({ variants, value, onChange, className }: VariantPickerProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  return (
    <RadioGroup
      className={className}
      legend={t('sizeLegend')}
      variant="card"
      orientation="horizontal"
      value={value}
      onValueChange={(size) => onChange(size as VariantSize)}
      options={variants.map((variant) => ({
        value: variant.id,
        label: t(`sizes.${variant.id}`),
        description: [variant.details?.[locale], formatMoney(variant.price, locale)]
          .filter(Boolean)
          .join(' · '),
      }))}
    />
  );
}

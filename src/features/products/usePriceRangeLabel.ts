'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { PriceRange } from '@/config/shop.config';
import { formatMoney } from '@/lib/format/money';

/** "Moins de 300 MAD" / "300 MAD – 500 MAD" / "Plus de 800 MAD". */
export function usePriceRangeLabel() {
  const locale = useLocale();
  const t = useTranslations('shop.price');

  return (range: PriceRange) => {
    const min = range.min !== undefined ? formatMoney(range.min, locale) : undefined;
    const max = range.max !== undefined ? formatMoney(range.max, locale) : undefined;
    if (min && max) return t('between', { min, max });
    if (max) return t('under', { max });
    return t('over', { min: min ?? '' });
  };
}

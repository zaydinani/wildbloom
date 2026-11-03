import { useLocale, useTranslations } from 'next-intl';
import type { Money } from '@/config/types';
import { formatMoney } from '@/lib/format/money';
import { cn } from '@/lib/utils/cn';
import styles from './PriceTag.module.css';

export interface PriceTagProps {
  /** Price in minor units (centimes). */
  amount: Money;
  /** Former price, shown struck through. */
  compareAt?: Money;
  /** Prefix with "À partir de" when several sizes exist. */
  from?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Formatted price in the shop currency, localized. */
export function PriceTag({
  amount,
  compareAt,
  from = false,
  size = 'md',
  className,
}: PriceTagProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  return (
    <p className={cn(styles.root, styles[size], className)}>
      {from && <span className={styles.from}>{t('from')}</span>}{' '}
      <span className={styles.amount}>{formatMoney(amount, locale)}</span>
      {compareAt !== undefined && compareAt > amount && (
        <s className={styles.compareAt}>{formatMoney(compareAt, locale)}</s>
      )}
    </p>
  );
}

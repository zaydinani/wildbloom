import { useLocale, useTranslations } from 'next-intl';
import type { Money } from '@/config/types';
import { formatMoney } from '@/lib/format/money';
import { compareMoney } from '@/lib/money';
import clsx from 'clsx';
import styles from './PriceTag.module.scss';

const sizeClass = {
  sm: styles.priceTagSizeSm,
  md: styles.priceTagSizeMd,
  lg: styles.priceTagSizeLg,
};

export type PriceTagProps = {
  price: Money;
  /** Former price, shown struck through. */
  compareAt?: Money;
  /** Prefix with "À partir de" when several sizes exist. */
  from?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

/** Formatted price in the shop currency, localized. */
export function PriceTag({
  price,
  compareAt,
  from = false,
  size = 'md',
  className,
}: PriceTagProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  return (
    <p className={clsx(styles.priceTag, sizeClass[size], className)}>
      {from && <span className={styles.priceTagFrom}>{t('from')}</span>}{' '}
      <span className={styles.priceTagAmount}>{formatMoney(price, locale)}</span>
      {compareAt !== undefined && compareMoney(compareAt, price) > 0 && (
        <s className={styles.priceTagCompareAt}>{formatMoney(compareAt, locale)}</s>
      )}
    </p>
  );
}

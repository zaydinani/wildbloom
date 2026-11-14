'use client';

import { useId, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui';
import type { Money } from '@/config/types';
import { amountToFreeDelivery, getDeliveryFee, orderTotal } from '@/lib/cart';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { formatMoney } from '@/lib/format/money';
import clsx from 'clsx';
import styles from './CartSummary.module.scss';

export type CartSummaryProps = {
  subtotal: Money;
  /** Buttons at the bottom (checkout, place order…). */
  actions?: ReactNode;
  title?: ReactNode;
  /** Shown between the title and the totals (e.g. the list of items). */
  children?: ReactNode;
  className?: string;
};

/** Order totals: subtotal, delivery and total. */
export function CartSummary({ subtotal, actions, title, children, className }: CartSummaryProps) {
  const locale = useLocale();
  const t = useTranslations('cart');
  const { delivery } = useSiteConfig();
  const fee = getDeliveryFee(subtotal, delivery);
  const toFree = amountToFreeDelivery(subtotal, delivery);
  const titleId = useId();

  return (
    <section className={clsx(styles.cartSummary, className)} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.cartSummaryTitle}>
        {title ?? t('summary')}
      </h2>

      {children}

      <dl className={styles.cartSummaryRows}>
        <div className={styles.cartSummaryRow}>
          <dt>{t('subtotal')}</dt>
          <dd>{formatMoney(subtotal, locale)}</dd>
        </div>

        <div className={styles.cartSummaryRow}>
          <dt>{t('delivery')}</dt>
          <dd>{fee.amount === 0 ? t('free') : formatMoney(fee, locale)}</dd>
        </div>

        <div className={clsx(styles.cartSummaryRow, styles.cartSummaryTotal)}>
          <dt>{t('total')}</dt>
          <dd>{formatMoney(orderTotal(subtotal, fee), locale)}</dd>
        </div>
      </dl>

      {toFree !== null && (
        <p className={styles.cartSummaryHint}>
          <Icon name="truck" size="sm" />
          {t('freeDeliveryHint', { amount: formatMoney(toFree, locale) })}
        </p>
      )}

      {actions && <div className={styles.cartSummaryActions}>{actions}</div>}

      <p className={styles.cartSummaryPayment}>
        <Icon name="checkCircle" size="sm" />
        {t('paymentNote')}
      </p>
    </section>
  );
}

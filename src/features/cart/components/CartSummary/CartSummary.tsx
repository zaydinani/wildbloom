'use client';

import { useId, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon, Select } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import type { Money } from '@/config/types';
import { amountToFreeDelivery, deliveryFee } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { cn } from '@/lib/utils/cn';
import styles from './CartSummary.module.css';

export interface CartSummaryProps {
  subtotal: Money;
  zoneId: string | undefined;
  /** Shows a neighbourhood picker; omit to display the fee read-only. */
  onZoneChange?: (zoneId: string | undefined) => void;
  /** Buttons at the bottom (checkout, place order…). */
  actions?: ReactNode;
  title?: ReactNode;
  /** Shown between the title and the totals (e.g. the list of items). */
  children?: ReactNode;
  className?: string;
}

/** Order totals: subtotal, delivery by neighbourhood, total. */
export function CartSummary({
  subtotal,
  zoneId,
  onZoneChange,
  actions,
  title,
  children,
  className,
}: CartSummaryProps) {
  const locale = useLocale();
  const t = useTranslations('cart');
  const fee = deliveryFee(zoneId, subtotal);
  const toFree = amountToFreeDelivery(subtotal);
  const titleId = useId();

  return (
    <section className={cn(styles.root, className)} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {title ?? t('summary')}
      </h2>

      {children}

      <dl className={styles.rows}>
        <div className={styles.row}>
          <dt>{t('subtotal')}</dt>
          <dd>{formatMoney(subtotal, locale)}</dd>
        </div>

        {onZoneChange && (
          <div className={styles.zone}>
            <Select
              size="sm"
              label={t('zoneLabel')}
              placeholder={t('zonePlaceholder')}
              value={zoneId ?? ''}
              onChange={(event) => onZoneChange(event.target.value || undefined)}
              options={siteConfig.delivery.zones.map((zone) => ({
                value: zone.id,
                label: `${zone.name[locale]} · ${formatMoney(zone.fee, locale)}`,
              }))}
            />
          </div>
        )}

        <div className={styles.row}>
          <dt>{t('delivery')}</dt>
          <dd>
            {fee === null ? (
              <span className={styles.muted}>{t('deliveryPending')}</span>
            ) : fee === 0 ? (
              t('free')
            ) : (
              formatMoney(fee, locale)
            )}
          </dd>
        </div>

        <div className={cn(styles.row, styles.total)}>
          <dt>{t('total')}</dt>
          <dd>{formatMoney(subtotal + (fee ?? 0), locale)}</dd>
        </div>
      </dl>

      {toFree !== null && (
        <p className={styles.hint}>
          <Icon name="truck" size="sm" />
          {t('freeDeliveryHint', { amount: formatMoney(toFree, locale) })}
        </p>
      )}

      {actions && <div className={styles.actions}>{actions}</div>}

      <p className={styles.payment}>
        <Icon name="checkCircle" size="sm" />
        {t('paymentNote')}
      </p>
    </section>
  );
}

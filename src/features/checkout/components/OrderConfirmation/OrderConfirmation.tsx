'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { OrderLineList } from '@/components/commerce';
import { buttonStyles, Icon, Skeleton } from '@/components/ui';
import { formatDeliveryDate } from '@/features/delivery/schedule';
import { intlLocale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { orderRepository } from '@/lib/orders';
import { whatsappUrl } from '@/lib/whatsapp';
import { useOrderMessage } from '../../useOrderMessage';
import styles from './OrderConfirmation.module.css';

/** Thank-you page for the order just placed (read from sessionStorage once the page is hydrated). */
export function OrderConfirmation() {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className={styles.loading} aria-busy="true">
        <Skeleton variant="circle" width="4rem" />
        <Skeleton height="2.5rem" width="60%" />
        <Skeleton variant="rect" height="16rem" />
      </div>
    );
  }

  return <ConfirmationContent />;
}

function ConfirmationContent() {
  const locale = useLocale();
  const t = useTranslations('confirmation');
  const orderMessage = useOrderMessage();
  // Mounted only on the client, so reading sessionStorage here is safe.
  const [order] = useState(() => orderRepository.getLastOrder());

  if (order === null) {
    return (
      <div className={styles.missing}>
        <h1 className={styles.title}>{t('missingTitle')}</h1>
        <p className={styles.lead}>{t('missingText')}</p>
        <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
          {t('continueShopping')}
        </Link>
      </div>
    );
  }

  const { delivery } = order;
  const slot = `${formatTimeOfDay(delivery.slot.start, locale)} – ${formatTimeOfDay(delivery.slot.end, locale)}`;
  const firstName = order.customer.fullName.split(' ')[0];

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <span className={styles.check}>
          <Icon name="check" size="lg" />
        </span>
        <h1 className={styles.title}>{t('title', { name: firstName ?? '' })}</h1>
        <p className={styles.lead}>{t('lead')}</p>
        <p className={styles.number}>
          {t('orderNumber')} <strong>{order.number}</strong>
        </p>
      </header>

      <section className={styles.whatsapp} aria-labelledby="confirm-whatsapp">
        <div>
          <h2 id="confirm-whatsapp" className={styles.whatsappTitle}>
            {t('whatsappTitle')}
          </h2>
          <p className={styles.whatsappText}>{t('whatsappText')}</p>
        </div>
        <a
          href={whatsappUrl(orderMessage(order))}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.whatsappButton}
        >
          <Icon name="whatsapp" />
          {t('whatsappAction')}
        </a>
      </section>

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{t('deliveryTitle')}</h2>
          <p className={styles.strong}>
            {formatDeliveryDate(delivery.date, intlLocale[locale])}, {slot}
          </p>
          <p>
            {delivery.address} — {delivery.zoneName[locale]}
          </p>
          {delivery.instructions && <p className={styles.muted}>{delivery.instructions}</p>}
          <p>
            {t('recipient', { name: delivery.recipient.name, phone: delivery.recipient.phone })}
          </p>
          {delivery.giftMessage && (
            <blockquote className={styles.message}>{delivery.giftMessage}</blockquote>
          )}
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{t('itemsTitle')}</h2>
          <OrderLineList lines={order.lines} />
          <dl className={styles.totals}>
            <div>
              <dt>{t('subtotal')}</dt>
              <dd>{formatMoney(order.subtotal, locale)}</dd>
            </div>
            <div>
              <dt>{t('deliveryFee')}</dt>
              <dd>{formatMoney(order.deliveryFee, locale)}</dd>
            </div>
            <div className={styles.total}>
              <dt>{t('toPay')}</dt>
              <dd>{formatMoney(order.total, locale)}</dd>
            </div>
          </dl>
          <p className={styles.muted}>
            <Icon name="truck" size="sm" /> {t('cod')}
          </p>
        </section>
      </div>

      <div className={styles.actions}>
        <Link href="/shop" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
          {t('continueShopping')}
        </Link>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { OrderLineList } from '@/components/commerce';
import { buttonStyles, Icon, Skeleton } from '@/components/ui';
import { formatDeliveryDate } from '@/lib/delivery/schedule';
import { intlLocale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { orderRepository } from '@/lib/orders';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { whatsappUrl } from '@/lib/whatsapp';
import { useOrderMessage } from '../../useOrderMessage';
import styles from './OrderConfirmation.module.scss';

/** Thank-you page for the order just placed (read from sessionStorage once the page is hydrated). */
export function OrderConfirmation() {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className={styles.orderConfirmationLoading} aria-busy="true">
        <Skeleton variant="circle" width="4rem" />
        <Skeleton height="2.5rem" width="60%" />
        <Skeleton variant="rect" height="16rem" />
      </div>
    );
  }

  return <ConfirmationContent />;
}

function ConfirmationContent() {
  const { contact } = useSiteConfig();
  const locale = useLocale();
  const t = useTranslations('confirmation');
  const tCart = useTranslations('cart');
  const orderMessage = useOrderMessage();
  // Mounted only on the client, so reading sessionStorage here is safe.
  const [order] = useState(() => orderRepository.getLastOrder());

  if (order === null) {
    return (
      <div className={styles.orderConfirmationMissing}>
        <h1 className={styles.orderConfirmationTitle}>{t('missingTitle')}</h1>
        <p className={styles.orderConfirmationLead}>{t('missingText')}</p>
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
    <div className={styles.orderConfirmation}>
      <header className={styles.orderConfirmationHeader}>
        <span className={styles.orderConfirmationCheck}>
          <Icon name="check" size="lg" />
        </span>
        <h1 className={styles.orderConfirmationTitle}>{t('title', { name: firstName ?? '' })}</h1>
        <p className={styles.orderConfirmationLead}>{t('lead')}</p>
        <p className={styles.orderConfirmationNumber}>
          {t('orderNumber')} <strong>{order.number}</strong>
        </p>
      </header>

      <section className={styles.orderConfirmationWhatsapp} aria-labelledby="confirm-whatsapp">
        <div>
          <h2 id="confirm-whatsapp" className={styles.orderConfirmationWhatsappTitle}>
            {t('whatsappTitle')}
          </h2>
          <p className={styles.orderConfirmationWhatsappText}>{t('whatsappText')}</p>
        </div>
        <a
          href={whatsappUrl({ phone: contact.whatsapp, message: orderMessage(order) })}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.orderConfirmationWhatsappButton}
        >
          <Icon name="whatsapp" />
          {t('whatsappAction')}
        </a>
      </section>

      <div className={styles.orderConfirmationGrid}>
        <section className={styles.orderConfirmationCard}>
          <h2 className={styles.orderConfirmationCardTitle}>{t('deliveryTitle')}</h2>
          <p className={styles.orderConfirmationStrong}>
            {formatDeliveryDate(delivery.date, intlLocale[locale])}, {slot}
          </p>
          <p>{delivery.address}</p>
          {delivery.instructions && (
            <p className={styles.orderConfirmationMuted}>{delivery.instructions}</p>
          )}
          <p>
            {t('recipient', { name: delivery.recipient.name, phone: delivery.recipient.phone })}
          </p>
          {delivery.giftMessage && (
            <blockquote className={styles.orderConfirmationMessage}>
              {delivery.giftMessage}
            </blockquote>
          )}
        </section>

        <section className={styles.orderConfirmationCard}>
          <h2 className={styles.orderConfirmationCardTitle}>{t('itemsTitle')}</h2>
          <OrderLineList lines={order.lines} />
          <dl className={styles.orderConfirmationTotals}>
            <div>
              <dt>{t('subtotal')}</dt>
              <dd>{formatMoney(order.subtotal, locale)}</dd>
            </div>
            <div>
              <dt>{t('deliveryFee')}</dt>
              <dd>
                {order.deliveryFee.amount === 0
                  ? tCart('free')
                  : formatMoney(order.deliveryFee, locale)}
              </dd>
            </div>
            <div className={styles.orderConfirmationTotal}>
              <dt>{t('toPay')}</dt>
              <dd>{formatMoney(order.total, locale)}</dd>
            </div>
          </dl>
          <p className={styles.orderConfirmationMuted}>
            <Icon name="truck" size="sm" /> {t('cod')}
          </p>
        </section>
      </div>

      <div className={styles.orderConfirmationActions}>
        <Link href="/shop" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
          {t('continueShopping')}
        </Link>
      </div>
    </div>
  );
}

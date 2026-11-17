import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { AdminOrderDetail } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, StatusBadge } from '@/components/admin';
import { buttonStyles, Card, Icon } from '@/components/ui';
import type { TimeOfDay } from '@/config/types';
import { OrderNotesForm } from '@/features/admin/orders/OrderNotesForm';
import { OrderStatusActions } from '@/features/admin/orders/OrderStatusActions';
import { PrintButton } from '@/features/admin/orders/PrintButton';
import { intlLocale, type Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { AdminApiError } from '@/lib/admin-api';
import { adminServerGet, getAdminUser } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { getSiteConfig } from '@/lib/data';
import { formatDeliveryDate } from '@/lib/delivery/schedule';
import { formatDateTime } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { internationalPhone, whatsappUrl } from '@/lib/whatsapp';
import styles from './page.module.scss';

type OrderPageProps = { params: Promise<{ locale: Locale; id: string }> };

/** The order, or a 404 page when the id is unknown. Fetched once per render (title + page). */
const loadOrder = cache(async (id: string): Promise<AdminOrderDetail> => {
  try {
    return (
      await adminServerGet<{ order: AdminOrderDetail }>(`/admin/orders/${encodeURIComponent(id)}`)
    ).order;
  } catch (error) {
    if (error instanceof AdminApiError && (error.status === 404 || error.status === 400))
      notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: OrderPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  // Signed out: the page itself redirects to login; no title needed.
  if (!(await getAdminUser())) return {};
  const [order, t] = await Promise.all([
    loadOrder(id),
    getTranslations({ locale, namespace: 'admin.orders' }),
  ]);
  return { title: t('detail.metaTitle', { number: order.number }) };
}

export default async function OrderPage({ params }: OrderPageProps) {
  const { locale, id } = await params;
  await requireAdmin(locale);
  const [order, siteConfig] = await Promise.all([loadOrder(id), getSiteConfig()]);
  const t = await getTranslations({ locale, namespace: 'admin.orders' });
  const tStatus = await getTranslations({ locale, namespace: 'admin.orderStatus' });
  // Messages to the customer and recipient are written in the language they ordered in.
  const tMessage = await getTranslations({
    locale: order.locale,
    namespace: 'admin.orders.whatsapp',
  });

  const money = (value: AdminOrderDetail['total']) => formatMoney(value, locale);
  const time = (value: string) => formatTimeOfDay(value as TimeOfDay, locale);
  const slot = `${time(order.timeSlot.start)} – ${time(order.timeSlot.end)}`;
  const deliveryDay = formatDeliveryDate(order.deliveryDate, intlLocale[locale]);
  const { callingCode } = siteConfig.location;

  const customerChat = whatsappUrl({
    phone: internationalPhone(order.customer.phone, callingCode),
    message: tMessage('customer', {
      name: order.customer.name,
      shop: siteConfig.name,
      number: order.number,
    }),
  });
  const recipientChat = whatsappUrl({
    phone: internationalPhone(order.recipient.phone, callingCode),
    message: tMessage('recipient', {
      name: order.recipient.name,
      shop: siteConfig.name,
      number: order.number,
      date: formatDeliveryDate(order.deliveryDate, intlLocale[order.locale]),
      start: formatTimeOfDay(order.timeSlot.start as TimeOfDay, order.locale),
      end: formatTimeOfDay(order.timeSlot.end as TimeOfDay, order.locale),
    }),
  });

  const items = (
    <ul className={styles.orderPageItems}>
      {order.items.map((item) => (
        <li key={item.id} className={styles.orderPageItem}>
          <div>
            <p className={styles.orderPageItemName}>
              {item.quantity} × {item.productName}
            </p>
            <p className={styles.orderPageMuted}>
              {item.variantLabel} · {money(item.unitPrice)}
            </p>
            {item.addOns.map((addOn) => (
              <p key={addOn.name} className={styles.orderPageMuted}>
                + {addOn.name} · {money(addOn.price)}
              </p>
            ))}
          </div>
          <span className={styles.orderPageItemTotal}>{money(item.lineTotal)}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className={styles.orderPageScreen}>
        <Link href="/admin/orders" className={styles.orderPageBack}>
          <Icon name="arrowStart" size="sm" />
          {t('detail.back')}
        </Link>
        <AdminPageHeader
          title={
            <span className={styles.orderPageTitle}>
              {order.number}
              <StatusBadge status={order.status} label={tStatus(order.status)} />
            </span>
          }
          description={t('detail.placedOn', {
            date: formatDateTime(order.createdAt, locale, siteConfig.timeZone),
          })}
          actions={
            <>
              <PrintButton label={t('detail.print')} />
              <a
                href={customerChat}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: 'outline' })}
              >
                <Icon name="whatsapp" size="sm" />
                {t('detail.whatsappCustomer')}
              </a>
              <a
                href={recipientChat}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: 'outline' })}
              >
                <Icon name="whatsapp" size="sm" />
                {t('detail.whatsappRecipient')}
              </a>
            </>
          }
        />

        <div className={styles.orderPageGrid}>
          <div className={styles.orderPageColumn}>
            <Card variant="outlined" padding="md">
              <h2 className={styles.orderPageHeading}>{t('detail.items')}</h2>
              {items}
              <dl className={styles.orderPageTotals}>
                <dt>{t('detail.subtotal')}</dt>
                <dd>{money(order.subtotal)}</dd>
                <dt>{t('detail.deliveryFee')}</dt>
                <dd>
                  {order.deliveryFee.amount === 0 ? t('detail.free') : money(order.deliveryFee)}
                </dd>
                <dt className={styles.orderPageGrandTotal}>{t('detail.total')}</dt>
                <dd className={styles.orderPageGrandTotal}>{money(order.total)}</dd>
              </dl>
              <p className={styles.orderPageMuted}>{t('detail.payment')}</p>
            </Card>

            <Card variant="outlined" padding="md">
              <h2 className={styles.orderPageHeading}>{t('detail.delivery')}</h2>
              <dl className={styles.orderPageFacts}>
                <dt>{t('detail.when')}</dt>
                <dd>
                  {deliveryDay}, {slot}
                </dd>
                <dt>{t('detail.recipient')}</dt>
                <dd>
                  {order.recipient.name} · <span dir="ltr">{order.recipient.phone}</span>
                </dd>
                <dt>{t('detail.address')}</dt>
                <dd>{order.address}</dd>
                {order.deliveryInstructions && (
                  <>
                    <dt>{t('detail.instructions')}</dt>
                    <dd>{order.deliveryInstructions}</dd>
                  </>
                )}
                <dt>{t('detail.giftMessage')}</dt>
                <dd>
                  {order.giftMessage ? <q>{order.giftMessage}</q> : t('detail.none')}
                  {order.anonymous && (
                    <span className={styles.orderPageMuted}>{t('detail.anonymous')}</span>
                  )}
                </dd>
              </dl>
            </Card>

            <Card variant="outlined" padding="md">
              <h2 className={styles.orderPageHeading}>{t('detail.customer')}</h2>
              <dl className={styles.orderPageFacts}>
                <dt>{t('detail.name')}</dt>
                <dd>{order.customer.name}</dd>
                <dt>{t('detail.phone')}</dt>
                <dd dir="ltr">{order.customer.phone}</dd>
                <dt>{t('detail.email')}</dt>
                <dd>{order.customer.email ?? t('detail.none')}</dd>
              </dl>
            </Card>
          </div>

          <div className={styles.orderPageColumn}>
            <Card variant="outlined" padding="md">
              <h2 className={styles.orderPageHeading}>{t('detail.status')}</h2>
              <OrderStatusActions orderId={order.id} status={order.status} />
              <h3 className={styles.orderPageSubheading}>{t('detail.history')}</h3>
              <ol className={styles.orderPageTimeline}>
                {order.history.map((entry) => (
                  <li key={entry.id} className={styles.orderPageTimelineEntry}>
                    <p className={styles.orderPageTimelineStatus}>
                      {entry.fromStatus
                        ? `${tStatus(entry.fromStatus)} → ${tStatus(entry.toStatus)}`
                        : t('detail.placedOnline')}
                    </p>
                    <p className={styles.orderPageMuted}>
                      {formatDateTime(entry.createdAt, locale, siteConfig.timeZone)} ·{' '}
                      {entry.changedBy?.name ?? t('detail.byCheckout')}
                    </p>
                    {/* The first entry's note is the API's own ("Order placed"), not a person's. */}
                    {entry.note && entry.fromStatus && (
                      <p className={styles.orderPageTimelineNote}>{entry.note}</p>
                    )}
                  </li>
                ))}
              </ol>
            </Card>

            <Card variant="outlined" padding="md">
              <OrderNotesForm orderId={order.id} notes={order.notes} />
            </Card>
          </div>
        </div>
      </div>

      {/* Printed instead of the page: what the courier needs, nothing about prices. */}
      <section className={styles.orderSlip} aria-hidden="true">
        <p className={styles.orderSlipShop}>{siteConfig.name}</p>
        <h1 className={styles.orderSlipTitle}>{t('slip.title', { number: order.number })}</h1>
        <dl className={styles.orderPageFacts}>
          <dt>{t('detail.when')}</dt>
          <dd>
            {deliveryDay}, {slot}
          </dd>
          <dt>{t('detail.recipient')}</dt>
          <dd>{order.recipient.name}</dd>
          <dt>{t('detail.phone')}</dt>
          <dd dir="ltr">{order.recipient.phone}</dd>
          <dt>{t('detail.address')}</dt>
          <dd>{order.address}</dd>
          {order.deliveryInstructions && (
            <>
              <dt>{t('detail.instructions')}</dt>
              <dd>{order.deliveryInstructions}</dd>
            </>
          )}
        </dl>
        <h2 className={styles.orderPageHeading}>{t('detail.items')}</h2>
        <ul className={styles.orderPageItems}>
          {order.items.map((item) => (
            <li key={item.id} className={styles.orderPageItem}>
              <span>
                {item.quantity} × {item.productName} ({item.variantLabel})
                {item.addOns.length > 0 &&
                  ` + ${item.addOns.map((addOn) => addOn.name).join(', ')}`}
              </span>
            </li>
          ))}
        </ul>
        {order.giftMessage && (
          <>
            <h2 className={styles.orderPageHeading}>{t('detail.giftMessage')}</h2>
            <p className={styles.orderSlipMessage}>{order.giftMessage}</p>
            <p className={styles.orderPageMuted}>
              {order.anonymous
                ? t('slip.anonymous')
                : t('slip.from', { name: order.customer.name })}
            </p>
          </>
        )}
      </section>
    </>
  );
}

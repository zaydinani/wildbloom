import type { Metadata } from 'next';
import Image from 'next/image';
import type { AdminOrderListItem, AdminStats } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  DataTable,
  StatCard,
  StatusBadge,
  type DataTableColumn,
} from '@/components/admin';
import type { TimeOfDay } from '@/config/types';
import { intlLocale, type Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { getSiteConfig } from '@/lib/data';
import { formatDeliveryDate } from '@/lib/delivery/schedule';
import { formatDateTime } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import styles from './page.module.scss';

type OverviewPageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: OverviewPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('overview') };
}

/** The dashboard's home: today's numbers, deliveries by slot, best sellers, latest orders. */
export default async function OverviewPage({ params }: OverviewPageProps) {
  const { locale } = await params;
  const user = await requireAdmin(locale);
  const [stats, siteConfig] = await Promise.all([
    adminServerGet<AdminStats>('/admin/stats'),
    getSiteConfig(),
  ]);
  const t = await getTranslations({ locale, namespace: 'admin.overview' });
  const tStatus = await getTranslations({ locale, namespace: 'admin.orderStatus' });
  const time = (value: string) => formatTimeOfDay(value as TimeOfDay, locale);
  const deliveriesTotal = stats.deliveriesToday.reduce((sum, slot) => sum + slot.count, 0);

  const orderColumns: DataTableColumn<AdminOrderListItem>[] = [
    {
      key: 'number',
      header: t('recent.number'),
      cell: (order) => (
        <Link
          href={{ pathname: '/admin/orders/[id]', params: { id: order.id } }}
          className={styles.overviewLink}
        >
          {order.number}
        </Link>
      ),
    },
    {
      key: 'status',
      header: t('recent.status'),
      cell: (order) => <StatusBadge status={order.status} label={tStatus(order.status)} />,
    },
    { key: 'customer', header: t('recent.customer'), cell: (order) => order.customer.name },
    {
      key: 'createdAt',
      header: t('recent.createdAt'),
      hideBelow: 'md',
      cell: (order) => formatDateTime(order.createdAt, locale, siteConfig.timeZone),
    },
    {
      key: 'total',
      header: t('recent.total'),
      align: 'end',
      cell: (order) => formatMoney(order.total, locale),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={t('title', { name: user.name })}
        description={formatDeliveryDate(stats.today, intlLocale[locale], 'long')}
      />

      <section aria-label={t('statsLabel')} className={styles.overviewStats}>
        <StatCard icon="bag" label={t('ordersToday')} value={stats.ordersToday} />
        <StatCard
          icon="clock"
          label={t('pending')}
          value={stats.pendingCount}
          hint={
            stats.pendingCount > 0 ? (
              <Link href={{ pathname: '/admin/orders', query: { status: 'PENDING' } }}>
                {t('pendingLink')}
              </Link>
            ) : undefined
          }
          highlight={stats.pendingCount > 0}
        />
        <StatCard label={t('revenueToday')} value={formatMoney(stats.revenue.today, locale)} />
        <StatCard label={t('revenueWeek')} value={formatMoney(stats.revenue.week, locale)} />
        <StatCard label={t('revenueMonth')} value={formatMoney(stats.revenue.month, locale)} />
      </section>
      <p className={styles.overviewNote}>{t('revenueNote')}</p>

      <div className={styles.overviewGrid}>
        <section className={styles.overviewPanel} aria-labelledby="overview-deliveries">
          <h2 id="overview-deliveries" className={styles.overviewHeading}>
            {t('deliveries.title')}
          </h2>
          {deliveriesTotal === 0 && <p className={styles.overviewMuted}>{t('deliveries.none')}</p>}
          <ul className={styles.overviewSlots}>
            {stats.deliveriesToday.map((slot) => (
              <li key={`${slot.key}-${slot.start}`} className={styles.overviewSlot}>
                <span>
                  {time(slot.start)} – {time(slot.end)}
                </span>
                <strong>{t('deliveries.count', { count: slot.count })}</strong>
              </li>
            ))}
          </ul>
          <Link
            href={{ pathname: '/admin/orders', query: { today: '1' } }}
            className={styles.overviewLink}
          >
            {t('deliveries.link')}
          </Link>
        </section>

        <section className={styles.overviewPanel} aria-labelledby="overview-top">
          <h2 id="overview-top" className={styles.overviewHeading}>
            {t('top.title')}
          </h2>
          {stats.topProducts.length === 0 ? (
            <p className={styles.overviewMuted}>{t('top.none')}</p>
          ) : (
            <ol className={styles.overviewTop}>
              {stats.topProducts.map((product) => (
                <li key={product.productId ?? product.name.fr} className={styles.overviewTopItem}>
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt=""
                      width={40}
                      height={40}
                      sizes="40px"
                      className={styles.overviewThumb}
                    />
                  ) : (
                    <span className={styles.overviewThumb} />
                  )}
                  <span className={styles.overviewTopName}>
                    {product.productId ? (
                      <Link
                        href={{
                          pathname: '/admin/products/[id]',
                          params: { id: product.productId },
                        }}
                      >
                        {product.name[locale]}
                      </Link>
                    ) : (
                      product.name[locale]
                    )}
                    <span className={styles.overviewMuted}>
                      {t('top.sold', { count: product.quantity })}
                    </span>
                  </span>
                  <span>{formatMoney(product.revenue, locale)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className={styles.overviewRecent} aria-labelledby="overview-recent">
        <h2 id="overview-recent" className={styles.overviewHeading}>
          {t('recent.title')}
        </h2>
        <DataTable
          caption={t('recent.title')}
          columns={orderColumns}
          rows={stats.recentOrders}
          getRowKey={(order) => order.id}
          emptyState={t('recent.none')}
        />
      </section>
    </>
  );
}

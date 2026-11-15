import type { Metadata } from 'next';
import type { AdminOrderList, AdminOrderListItem } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, DataTable, StatusBadge, type DataTableColumn } from '@/components/admin';
import { Pagination } from '@/components/ui';
import { OrdersFilters } from '@/features/admin/orders/OrdersFilters';
import {
  ordersHref,
  parseOrderQuery,
  sortHref,
  toOrderParams,
} from '@/features/admin/orders/orderQuery';
import { formatDeliveryDate } from '@/lib/delivery/schedule';
import type { Locale } from '@/i18n/locales';
import { intlLocale } from '@/i18n/locales';
import { getPathname, Link } from '@/i18n/navigation';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { getSiteConfig } from '@/lib/data';
import { formatDateTime } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import type { TimeOfDay } from '@/config/types';
import styles from './page.module.scss';

type OrdersPageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: OrdersPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('orders') };
}

export default async function OrdersPage({ params, searchParams }: OrdersPageProps) {
  const { locale } = await params;
  await requireAdmin(locale);
  const query = parseOrderQuery(await searchParams);
  const [data, siteConfig, t, tStatus] = await Promise.all([
    adminServerGet<AdminOrderList>(`/admin/orders?${new URLSearchParams(toOrderParams(query))}`),
    getSiteConfig(),
    getTranslations({ locale, namespace: 'admin.orders' }),
    getTranslations({ locale, namespace: 'admin.orderStatus' }),
  ]);
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const time = (value: string) => formatTimeOfDay(value as TimeOfDay, locale);

  const columns: DataTableColumn<AdminOrderListItem>[] = [
    {
      key: 'number',
      header: t('columns.number'),
      sortHref: sortHref(query, 'number'),
      cell: (order) => (
        <Link
          href={{ pathname: '/admin/orders/[id]', params: { id: order.id } }}
          className={styles.ordersPageNumber}
        >
          {order.number}
        </Link>
      ),
    },
    {
      key: 'status',
      header: t('columns.status'),
      cell: (order) => <StatusBadge status={order.status} label={tStatus(order.status)} />,
    },
    {
      key: 'deliveryDate',
      header: t('columns.delivery'),
      sortHref: sortHref(query, 'deliveryDate'),
      cell: (order) => (
        <>
          {formatDeliveryDate(order.deliveryDate, intlLocale[locale], 'short')}
          <span className={styles.ordersPageMuted}>
            {time(order.timeSlot.start)} – {time(order.timeSlot.end)}
          </span>
        </>
      ),
    },
    {
      key: 'customer',
      header: t('columns.customer'),
      cell: (order) => (
        <>
          {order.customer.name}
          <span className={styles.ordersPageMuted} dir="ltr">
            {order.customer.phone}
          </span>
        </>
      ),
    },
    {
      key: 'createdAt',
      header: t('columns.createdAt'),
      sortHref: sortHref(query, 'createdAt'),
      hideBelow: 'md',
      cell: (order) => formatDateTime(order.createdAt, locale, siteConfig.timeZone),
    },
    {
      key: 'items',
      header: t('columns.items'),
      align: 'end',
      hideBelow: 'lg',
      cell: (order) => order.itemCount,
    },
    {
      key: 'total',
      header: t('columns.total'),
      sortHref: sortHref(query, 'total'),
      align: 'end',
      cell: (order) => formatMoney(order.total, locale),
    },
  ];

  return (
    <>
      <AdminPageHeader title={t('title')} description={t('count', { count: data.total })} />
      <OrdersFilters query={query} />
      <DataTable
        caption={t('title')}
        columns={columns}
        rows={data.items}
        getRowKey={(order) => order.id}
        sort={{ key: query.sort, direction: query.dir }}
        sortLabels={{ ascending: t('sort.ascending'), descending: t('sort.descending') }}
        emptyState={t('empty')}
      />
      <Pagination
        className={styles.ordersPagePagination}
        currentPage={Math.min(query.page, totalPages)}
        totalPages={totalPages}
        getHref={(page) => getPathname({ href: ordersHref(query, { page }), locale })}
        labels={{
          nav: t('pagination.nav'),
          previous: t('pagination.previous'),
          next: t('pagination.next'),
          page: (page) => t('pagination.page', { page }),
        }}
      />
    </>
  );
}

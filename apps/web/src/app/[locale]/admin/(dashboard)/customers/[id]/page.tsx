import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { AdminCustomerDetail, AdminOrderListItem } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import {
  AdminPageHeader,
  DataTable,
  StatCard,
  StatusBadge,
  type DataTableColumn,
} from '@/components/admin';
import { Icon } from '@/components/ui';
import { intlLocale, type Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { AdminApiError } from '@/lib/admin-api';
import { adminServerGet, getAdminUser } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { getSiteConfig } from '@/lib/data';
import { formatDeliveryDate } from '@/lib/delivery/schedule';
import { formatDateTime } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';
import { internationalPhone, whatsappUrl } from '@/lib/whatsapp';
import styles from '../customers.module.scss';

type CustomerPageProps = { params: Promise<{ locale: Locale; id: string }> };

/** The customer, or a 404 page. Fetched once per render (title + page). */
const loadCustomer = cache(async (id: string): Promise<AdminCustomerDetail> => {
  try {
    return (
      await adminServerGet<{ customer: AdminCustomerDetail }>(
        `/admin/customers/${encodeURIComponent(id)}`,
      )
    ).customer;
  } catch (error) {
    if (error instanceof AdminApiError && (error.status === 404 || error.status === 400))
      notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: CustomerPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!(await getAdminUser())) return {};
  return { title: (await loadCustomer(id)).name };
}

/** One customer: contact details, totals, and every order they placed. */
export default async function CustomerPage({ params }: CustomerPageProps) {
  const { locale, id } = await params;
  await requireAdmin(locale);
  const [customer, siteConfig] = await Promise.all([loadCustomer(id), getSiteConfig()]);
  const t = await getTranslations({ locale, namespace: 'admin.customers' });
  const tStatus = await getTranslations({ locale, namespace: 'admin.orderStatus' });

  const columns: DataTableColumn<AdminOrderListItem>[] = [
    {
      key: 'number',
      header: t('orders.number'),
      cell: (order) => (
        <Link
          href={{ pathname: '/admin/orders/[id]', params: { id: order.id } }}
          className={styles.customersName}
        >
          {order.number}
        </Link>
      ),
    },
    {
      key: 'status',
      header: t('orders.status'),
      cell: (order) => <StatusBadge status={order.status} label={tStatus(order.status)} />,
    },
    {
      key: 'createdAt',
      header: t('orders.createdAt'),
      hideBelow: 'md',
      cell: (order) => formatDateTime(order.createdAt, locale, siteConfig.timeZone),
    },
    {
      key: 'delivery',
      header: t('orders.delivery'),
      cell: (order) => formatDeliveryDate(order.deliveryDate, intlLocale[locale], 'short'),
    },
    {
      key: 'total',
      header: t('orders.total'),
      align: 'end',
      cell: (order) => formatMoney(order.total, locale),
    },
  ];

  return (
    <>
      <Link href="/admin/customers" className={styles.customersBack}>
        <Icon name="arrowStart" size="sm" />
        {t('back')}
      </Link>
      <AdminPageHeader
        title={customer.name}
        description={t('since', {
          date: formatDateTime(customer.createdAt, locale, siteConfig.timeZone),
        })}
      />
      <ul className={styles.customersContact}>
        <li>
          <a href={`tel:${customer.phone}`} dir="ltr">
            {customer.phone}
          </a>
          {' · '}
          <a
            href={whatsappUrl({
              phone: internationalPhone(customer.phone, siteConfig.location.callingCode),
            })}
            target="_blank"
            rel="noopener"
          >
            {t('whatsapp')}
          </a>
        </li>
        {customer.email && (
          <li>
            <a href={`mailto:${customer.email}`}>{customer.email}</a>
          </li>
        )}
      </ul>
      <div className={styles.customersSummary}>
        <StatCard label={t('orderCount')} value={customer.orderCount} />
        <StatCard label={t('spent')} value={formatMoney(customer.totalSpent, locale)} />
        <StatCard
          label={t('lastOrder')}
          value={
            customer.lastOrderAt
              ? formatDateTime(customer.lastOrderAt, locale, siteConfig.timeZone)
              : '—'
          }
        />
      </div>
      <h2 className={styles.customersHeading}>{t('orders.title')}</h2>
      <DataTable
        caption={t('orders.title')}
        columns={columns}
        rows={customer.orders}
        getRowKey={(order) => order.id}
        emptyState={t('orders.empty')}
      />
    </>
  );
}

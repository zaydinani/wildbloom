import type { Metadata } from 'next';
import type { AdminCustomerList, AdminCustomerListItem } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, DataTable, type DataTableColumn } from '@/components/admin';
import { Pagination } from '@/components/ui';
import { CustomersSearch } from '@/features/admin/customers/CustomersSearch';
import {
  customerSortHref,
  customersHref,
  parseCustomerQuery,
  toCustomerParams,
} from '@/features/admin/customers/customerQuery';
import type { Locale } from '@/i18n/locales';
import { getPathname, Link } from '@/i18n/navigation';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { getSiteConfig } from '@/lib/data';
import { formatDateTime } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';
import styles from './customers.module.scss';

type CustomersPageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: CustomersPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('customers') };
}

/** Everyone who ordered, with their number of orders and what they spent. */
export default async function CustomersPage({ params, searchParams }: CustomersPageProps) {
  const { locale } = await params;
  await requireAdmin(locale);
  const query = parseCustomerQuery(await searchParams);
  const [data, siteConfig] = await Promise.all([
    adminServerGet<AdminCustomerList>(
      `/admin/customers?${new URLSearchParams(toCustomerParams(query))}`,
    ),
    getSiteConfig(),
  ]);
  const t = await getTranslations({ locale, namespace: 'admin.customers' });
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  const columns: DataTableColumn<AdminCustomerListItem>[] = [
    {
      key: 'name',
      header: t('columns.name'),
      sortHref: customerSortHref(query, 'name'),
      cell: (customer) => (
        <>
          <Link
            href={{ pathname: '/admin/customers/[id]', params: { id: customer.id } }}
            className={styles.customersName}
          >
            {customer.name}
          </Link>
          <span className={styles.customersMuted} dir="ltr">
            {customer.phone}
          </span>
        </>
      ),
    },
    {
      key: 'email',
      header: t('columns.email'),
      hideBelow: 'lg',
      cell: (customer) => customer.email ?? '—',
    },
    {
      key: 'orderCount',
      header: t('columns.orders'),
      sortHref: customerSortHref(query, 'orderCount'),
      align: 'end',
      cell: (customer) => customer.orderCount,
    },
    {
      key: 'totalSpent',
      header: t('columns.spent'),
      align: 'end',
      hideBelow: 'sm',
      cell: (customer) => formatMoney(customer.totalSpent, locale),
    },
    {
      key: 'lastOrderAt',
      header: t('columns.lastOrder'),
      sortHref: customerSortHref(query, 'lastOrderAt'),
      hideBelow: 'md',
      cell: (customer) =>
        customer.lastOrderAt
          ? formatDateTime(customer.lastOrderAt, locale, siteConfig.timeZone)
          : '—',
    },
  ];

  return (
    <>
      <AdminPageHeader title={t('title')} description={t('count', { count: data.total })} />
      <CustomersSearch query={query} />
      <DataTable
        caption={t('title')}
        columns={columns}
        rows={data.items}
        getRowKey={(customer) => customer.id}
        sort={{ key: query.sort, direction: query.dir }}
        sortLabels={{ ascending: t('sort.ascending'), descending: t('sort.descending') }}
        emptyState={query.q ? t('emptySearch') : t('empty')}
      />
      <Pagination
        className={styles.customersPagination}
        currentPage={Math.min(query.page, totalPages)}
        totalPages={totalPages}
        getHref={(page) => getPathname({ href: customersHref(query, { page }), locale })}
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

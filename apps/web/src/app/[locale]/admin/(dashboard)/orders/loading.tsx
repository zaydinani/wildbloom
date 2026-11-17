import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, DataTable } from '@/components/admin';

/** Shown while the orders list loads (filters and pages change the URL, so the page reloads). */
export default async function OrdersLoading() {
  const t = await getTranslations('admin.orders');
  const keys = ['number', 'status', 'delivery', 'customer', 'total'] as const;
  const columns = keys.map((key) => ({ key, header: t(`columns.${key}`), cell: () => null }));
  return (
    <>
      <AdminPageHeader title={t('title')} />
      <DataTable caption={t('title')} columns={columns} rows={[]} getRowKey={() => ''} loading />
    </>
  );
}

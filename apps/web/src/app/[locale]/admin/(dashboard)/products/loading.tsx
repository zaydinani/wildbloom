import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, DataTable } from '@/components/admin';

/** Shown while the products list loads (filters and pages change the URL, so the page reloads). */
export default async function ProductsLoading() {
  const t = await getTranslations('admin.products');
  const keys = ['name', 'price', 'stock', 'featured'] as const;
  const columns = keys.map((key) => ({ key, header: t(`columns.${key}`), cell: () => null }));
  return (
    <>
      <AdminPageHeader title={t('title')} />
      <DataTable caption={t('title')} columns={columns} rows={[]} getRowKey={() => ''} loading />
    </>
  );
}

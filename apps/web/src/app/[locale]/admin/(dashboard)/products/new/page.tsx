import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { Icon } from '@/components/ui';
import { ProductForm } from '@/features/admin/products/ProductForm';
import { loadProductOptions } from '@/features/admin/products/productOptions';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { requireAdmin } from '@/lib/admin-api/session';
import styles from '../product.module.scss';

type NewProductPageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: NewProductPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.products' });
  return { title: t('newTitle') };
}

export default async function NewProductPage({ params }: NewProductPageProps) {
  const { locale } = await params;
  await requireAdmin(locale);
  const [{ options, currency }, t] = await Promise.all([
    loadProductOptions(locale),
    getTranslations({ locale, namespace: 'admin.products' }),
  ]);
  return (
    <>
      <Link href="/admin/products" className={styles.productPageBack}>
        <Icon name="arrowStart" size="sm" />
        {t('back')}
      </Link>
      <AdminPageHeader title={t('newTitle')} />
      <ProductForm currency={currency} options={options} />
    </>
  );
}

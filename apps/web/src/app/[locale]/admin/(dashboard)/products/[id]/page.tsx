import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { AdminProduct } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { Icon } from '@/components/ui';
import { ProductForm } from '@/features/admin/products/ProductForm';
import { loadProductOptions } from '@/features/admin/products/productOptions';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { AdminApiError } from '@/lib/admin-api';
import { adminServerGet, getAdminUser } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import styles from '../product.module.scss';

type ProductPageProps = { params: Promise<{ locale: Locale; id: string }> };

/** The product, or a 404 page when the id is unknown. Fetched once per render (title + page). */
const loadProduct = cache(async (id: string): Promise<AdminProduct> => {
  try {
    return (
      await adminServerGet<{ product: AdminProduct }>(`/admin/products/${encodeURIComponent(id)}`)
    ).product;
  } catch (error) {
    if (error instanceof AdminApiError && (error.status === 404 || error.status === 400))
      notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { locale, id } = await params;
  // Signed out: the page itself redirects to login; no title needed.
  if (!(await getAdminUser())) return {};
  const [product, t] = await Promise.all([
    loadProduct(id),
    getTranslations({ locale, namespace: 'admin.products' }),
  ]);
  return { title: t('editTitle', { name: product.translations[locale].name }) };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { locale, id } = await params;
  await requireAdmin(locale);
  const [product, { options }, t] = await Promise.all([
    loadProduct(id),
    loadProductOptions(locale),
    getTranslations({ locale, namespace: 'admin.products' }),
  ]);
  return (
    <>
      <Link href="/admin/products" className={styles.productPageBack}>
        <Icon name="arrowStart" size="sm" />
        {t('back')}
      </Link>
      <AdminPageHeader title={product.translations[locale].name} />
      {/* Keyed by id: opening another product starts from its own saved values. */}
      <ProductForm
        key={product.id}
        product={product}
        currency={product.currency}
        options={options}
      />
    </>
  );
}

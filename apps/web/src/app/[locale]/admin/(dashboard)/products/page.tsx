import type { Metadata } from 'next';
import Image from 'next/image';
import type { AdminProductList, AdminProductListItem, Category } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, DataTable, type DataTableColumn } from '@/components/admin';
import { Badge, buttonStyles, Pagination } from '@/components/ui';
import { ProductToggle } from '@/features/admin/products/ProductToggle';
import { ProductsFilters } from '@/features/admin/products/ProductsFilters';
import {
  parseProductQuery,
  productSortHref,
  productsHref,
  toProductParams,
} from '@/features/admin/products/productQuery';
import type { Locale } from '@/i18n/locales';
import { getPathname, Link } from '@/i18n/navigation';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { getSiteConfig } from '@/lib/data';
import { formatDateTime } from '@/lib/format/date';
import { formatMoney } from '@/lib/format/money';
import styles from './page.module.scss';

type ProductsPageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: ProductsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('products') };
}

export default async function ProductsPage({ params, searchParams }: ProductsPageProps) {
  const { locale } = await params;
  await requireAdmin(locale);
  const query = parseProductQuery(await searchParams);
  const [data, categories, siteConfig, t] = await Promise.all([
    adminServerGet<AdminProductList>(
      `/admin/products?${new URLSearchParams(toProductParams(query))}`,
    ),
    adminServerGet<{ items: Category[] }>(`/categories?locale=${locale}`),
    getSiteConfig(),
    getTranslations({ locale, namespace: 'admin.products' }),
  ]);
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const price = (product: AdminProductListItem) =>
    product.minPrice.amount === product.maxPrice.amount
      ? formatMoney(product.minPrice, locale)
      : `${formatMoney(product.minPrice, locale)} – ${formatMoney(product.maxPrice, locale)}`;

  const columns: DataTableColumn<AdminProductListItem>[] = [
    {
      key: 'image',
      header: t('columns.image'),
      hideBelow: 'sm',
      cell: (product) =>
        product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            width={48}
            height={48}
            sizes="48px"
            className={styles.productsPageThumb}
          />
        ) : null,
    },
    {
      key: 'name',
      header: t('columns.name'),
      cell: (product) => (
        <>
          <Link
            href={{ pathname: '/admin/products/[id]', params: { id: product.id } }}
            className={styles.productsPageName}
          >
            {product.name[locale]}
          </Link>
          {!product.active && (
            <Badge size="sm" className={styles.productsPageBadge}>
              {t('archived')}
            </Badge>
          )}
        </>
      ),
    },
    {
      key: 'price',
      header: t('columns.price'),
      sortHref: productSortHref(query, 'price'),
      align: 'end',
      cell: (product) => <span className={styles.productsPagePrice}>{price(product)}</span>,
    },
    {
      key: 'inStock',
      header: t('columns.stock'),
      cell: (product) => (
        <ProductToggle
          productId={product.id}
          field="inStock"
          value={product.inStock}
          label={t('toggles.stockLabel', { name: product.name[locale] })}
          onText={t('toggles.inStock')}
          offText={t('toggles.outOfStock')}
        />
      ),
    },
    {
      key: 'featured',
      header: t('columns.featured'),
      hideBelow: 'md',
      cell: (product) => (
        <ProductToggle
          productId={product.id}
          field="featured"
          value={product.featured}
          label={t('toggles.featuredLabel', { name: product.name[locale] })}
          onText={t('toggles.featured')}
          offText={t('toggles.notFeatured')}
        />
      ),
    },
    {
      key: 'sortOrder',
      header: t('columns.sortOrder'),
      sortHref: productSortHref(query, 'sortOrder'),
      align: 'end',
      hideBelow: 'lg',
      cell: (product) => product.sortOrder,
    },
    {
      key: 'updatedAt',
      header: t('columns.updatedAt'),
      sortHref: productSortHref(query, 'updatedAt'),
      hideBelow: 'lg',
      cell: (product) => formatDateTime(product.updatedAt, locale, siteConfig.timeZone),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={t('title')}
        description={t('count', { count: data.total })}
        actions={
          <Link href="/admin/products/new" className={buttonStyles()}>
            {t('new')}
          </Link>
        }
      />
      <ProductsFilters
        query={query}
        categories={categories.items.map((category) => ({
          id: category.id,
          name: category.name[locale],
        }))}
      />
      <DataTable
        caption={t('title')}
        columns={columns}
        rows={data.items}
        getRowKey={(product) => product.id}
        sort={{ key: query.sort, direction: query.dir }}
        sortLabels={{ ascending: t('sort.ascending'), descending: t('sort.descending') }}
        emptyState={t('empty')}
      />
      <Pagination
        className={styles.productsPagePagination}
        currentPage={Math.min(query.page, totalPages)}
        totalPages={totalPages}
        getHref={(page) => getPathname({ href: productsHref(query, { page }), locale })}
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

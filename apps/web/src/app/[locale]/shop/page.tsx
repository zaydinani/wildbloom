import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container, PageHeader } from '@/components/layout';
import { Pagination } from '@/components/ui';
import { getSiteConfig } from '@/lib/data';
import { shopConfig } from '@/config/shop.config';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import { ShopEmpty } from '@/features/products/components/ShopEmpty';
import { ShopView } from '@/features/products/components/ShopView';
import {
  parseShopParams,
  toProductQuery,
  toShopHref,
  type RawSearchParams,
} from '@/features/products/shopParams';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';
import { buildMetadata } from '@/lib/seo/metadata';
import { getCategories, getColors, getFlowerTypes, getOccasions, getProducts } from '@/lib/data';

type ShopPageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({ params }: ShopPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'shop' });
  const city = siteConfig.location.city[locale];
  // Filtered / paginated views all point their canonical at the main shop URL.
  return buildMetadata({
    locale,
    href: '/shop',
    title: t('metaTitle', { city }),
    description: t('description', { city }),
  });
}

export default async function ShopPage({ params, searchParams }: ShopPageProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('shop');
  const tCrumbs = await getTranslations('breadcrumbs');

  const filters = parseShopParams(await searchParams);
  const [{ items, total }, categories, occasions, flowerTypes, colors] = await Promise.all([
    getProducts(toProductQuery(filters)),
    getCategories(),
    getOccasions(),
    getFlowerTypes(),
    getColors(),
  ]);
  const totalPages = Math.ceil(total / shopConfig.pageSize);
  const pageHref = (page: number) => localizedPath(toShopHref({ ...filters, page }), locale);

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description', { city: siteConfig.location.city[locale] })}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('title') },
        ]}
      />
      <Container size="xl">
        <ShopView
          filters={filters}
          options={{ categories, occasions, flowerTypes, colors }}
          total={total}
        >
          {items.length > 0 ? (
            <>
              <ShopProductGrid products={items} columns={3} priorityCount={3} />
              <Pagination
                currentPage={Math.min(filters.page, totalPages)}
                totalPages={totalPages}
                getHref={pageHref}
                labels={{
                  nav: t('pagination.nav'),
                  previous: t('pagination.previous'),
                  next: t('pagination.next'),
                  page: (page) => t('pagination.page', { page }),
                }}
              />
            </>
          ) : (
            <ShopEmpty />
          )}
        </ShopView>
      </Container>
    </>
  );
}

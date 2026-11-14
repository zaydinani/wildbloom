import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Section } from '@/components/layout';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/ui';
import { shopConfig } from '@/config/shop.config';
import { getSiteConfig } from '@/lib/data';
import { ProductDetail } from '@/features/products/components/ProductDetail';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';
import { routing } from '@/i18n/routing';
import {
  getAddOnsByIds,
  getAllProductSlugs,
  getOccasions,
  getProductBySlug,
  getRelatedProducts,
} from '@/lib/data';
import { breadcrumbJsonLd, productJsonLd } from '@/lib/seo/jsonLd';
import { buildMetadata, productTitle } from '@/lib/seo/metadata';
import { localizedUrl } from '@/lib/seo/urls';

type ProductPageProps = {
  params: Promise<{ locale: Locale; slug: string }>;
};

export async function generateStaticParams() {
  // API unreachable at build time: build nothing ahead, pages render on first visit.
  const slugs = await getAllProductSlugs().catch(() => []);
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale, slug } = await params;
  const product = await getProductBySlug(slug, locale);
  if (!product) return {};
  const t = await getTranslations({ locale, namespace: 'product' });
  const image = product.images[0];
  return buildMetadata({
    locale,
    href: { pathname: '/shop/[slug]', params: { slug: product.slug } },
    ...(await productTitle(
      locale,
      product.name[locale],
      t('metaTitle', { name: product.name[locale], city: siteConfig.location.city[locale] }),
    )),
    description: product.shortDescription[locale],
    image: image && { url: image.src, alt: image.alt[locale] },
  });
}

export default async function ProductPage({ params }: ProductPageProps) {
  const siteConfig = await getSiteConfig();
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const product = await getProductBySlug(slug, locale);
  if (!product) notFound();

  const [addOns, allOccasions, related] = await Promise.all([
    getAddOnsByIds(product.addOnIds),
    getOccasions(),
    getRelatedProducts(product, shopConfig.relatedCount),
  ]);
  const occasions = allOccasions.filter((occasion) => product.occasionIds.includes(occasion.id));
  const t = await getTranslations('product');
  const tCrumbs = await getTranslations('breadcrumbs');
  const tNav = await getTranslations('nav');

  const crumbs = [
    { label: tCrumbs('home'), href: localizedPath('/', locale) },
    { label: tNav('shop'), href: localizedPath('/shop', locale) },
    { label: product.name[locale] },
  ];
  const url = localizedUrl({ pathname: '/shop/[slug]', params: { slug: product.slug } }, locale);

  return (
    <>
      <JsonLd data={[productJsonLd(product, locale, siteConfig), breadcrumbJsonLd(crumbs, url)]} />
      <Section spacing="sm" containerSize="xl">
        <ProductDetail
          product={product}
          addOns={addOns}
          occasions={occasions}
          breadcrumbs={<Breadcrumbs label={tCrumbs('label')} items={crumbs} />}
        />
      </Section>
      {related.length > 0 && (
        <Section title={t('related')} containerSize="xl" tone="muted">
          <ShopProductGrid products={related} />
        </Section>
      )}
    </>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CollectionCard } from '@/components/commerce';
import { PageHeader, Section } from '@/components/layout';
import { CardRail } from '@/components/sections';
import { buttonStyles } from '@/components/ui';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import { getSiteConfig } from '@/lib/data';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { buildMetadata } from '@/lib/seo/metadata';
import { routing } from '@/i18n/routing';
import { getOccasionBySlug, getOccasions, getProducts } from '@/lib/data';

type OccasionPageProps = {
  params: Promise<{ locale: Locale; slug: string }>;
};

export async function generateStaticParams() {
  // API unreachable at build time: build nothing ahead, pages render on first visit.
  const occasions = await getOccasions().catch(() => []);
  return routing.locales.flatMap((locale) =>
    occasions.map((occasion) => ({ locale, slug: occasion.slug })),
  );
}

export async function generateMetadata({ params }: OccasionPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale, slug } = await params;
  const occasion = await getOccasionBySlug(slug);
  if (!occasion) return {};
  const t = await getTranslations({ locale, namespace: 'occasions' });
  const city = siteConfig.location.city[locale];
  return buildMetadata({
    locale,
    href: { pathname: '/occasions/[slug]', params: { slug: occasion.slug } },
    title: t('landingMetaTitle', { occasion: occasion.name[locale], city }),
    description: t('landingMetaDescription', {
      description: occasion.description[locale],
      occasion: occasion.name[locale].toLowerCase(),
      city,
    }),
    image: { url: occasion.image.src, alt: occasion.image.alt[locale] },
  });
}

export default async function OccasionPage({ params }: OccasionPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const occasion = await getOccasionBySlug(slug);
  if (!occasion) notFound();

  const [{ items }, occasions] = await Promise.all([
    getProducts({ occasion: occasion.id, sort: 'featured' }),
    getOccasions(),
  ]);
  const others = occasions.filter((other) => other.id !== occasion.id);
  const t = await getTranslations('occasions');
  const tCrumbs = await getTranslations('breadcrumbs');

  return (
    <>
      <PageHeader
        title={t('landingTitle', { occasion: occasion.name[locale] })}
        description={occasion.description[locale]}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('title'), href: localizedPath('/occasions', locale) },
          { label: occasion.name[locale] },
        ]}
      />
      <Section
        spacing="sm"
        containerSize="xl"
        title={t('selection', { count: items.length })}
        action={
          <Link
            href={{ pathname: '/shop', query: { occasion: occasion.id } }}
            className={buttonStyles({ variant: 'outline', size: 'sm' })}
          >
            {t('filterInShop')}
          </Link>
        }
      >
        <ShopProductGrid products={items} priorityCount={4} />
      </Section>
      <Section title={t('others')} containerSize="xl" tone="muted">
        <CardRail itemSize="sm">
          {others.map((other) => (
            <CollectionCard
              key={other.id}
              variant="compact"
              href={{ pathname: '/occasions/[slug]', params: { slug: other.slug } }}
              title={other.name[locale]}
              image={{ src: other.image.src, alt: other.image.alt[locale] }}
            />
          ))}
        </CardRail>
      </Section>
    </>
  );
}

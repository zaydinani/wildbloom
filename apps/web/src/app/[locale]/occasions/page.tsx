import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CollectionCard } from '@/components/commerce';
import { Container, PageHeader } from '@/components/layout';
import { CollectionGrid } from '@/components/sections';
import { getSiteConfig } from '@/lib/data';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';
import { buildMetadata } from '@/lib/seo/metadata';
import { getOccasions } from '@/lib/data';

type OccasionsPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: OccasionsPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'occasions' });
  const city = siteConfig.location.city[locale];
  return buildMetadata({
    locale,
    href: '/occasions',
    title: t('metaTitle', { city }),
    description: t('description', { city }),
  });
}

export default async function OccasionsPage({ params }: OccasionsPageProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('occasions');
  const tCrumbs = await getTranslations('breadcrumbs');
  const occasions = await getOccasions();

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
        <CollectionGrid>
          {occasions.map((occasion) => (
            <CollectionCard
              key={occasion.id}
              href={{ pathname: '/occasions/[slug]', params: { slug: occasion.slug } }}
              title={occasion.name[locale]}
              description={occasion.description[locale]}
              image={{ src: occasion.image.src, alt: occasion.image.alt[locale] }}
              headingLevel={2}
            />
          ))}
        </CollectionGrid>
      </Container>
    </>
  );
}

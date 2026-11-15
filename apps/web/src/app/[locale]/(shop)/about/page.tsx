import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader, Section } from '@/components/layout';
import { CtaBanner, FeatureList, MediaText } from '@/components/sections';
import { buttonStyles } from '@/components/ui';
import { getSiteConfig } from '@/lib/data';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { getAboutContent } from '@/lib/data';
import { buildMetadata } from '@/lib/seo/metadata';

type AboutPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: AboutPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  const city = siteConfig.location.city[locale];
  return buildMetadata({
    locale,
    href: '/about',
    title: t('metaTitle', { city }),
    description: t('description', { city }),
  });
}

export default async function AboutPage({ params }: AboutPageProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('about');
  const tCrumbs = await getTranslations('breadcrumbs');
  const content = await getAboutContent();
  const city = siteConfig.location.city[locale];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description', { city })}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('title') },
        ]}
      />

      <MediaText
        shape="arch"
        eyebrow={t('story.eyebrow')}
        title={t('story.title', { city })}
        image={{ src: content.storyImage.src, alt: content.storyImage.alt[locale] }}
      >
        <p>{t('story.p1', { city, name: siteConfig.name })}</p>
        <p>{t('story.p2')}</p>
      </MediaText>

      <Section
        title={t('values.title')}
        eyebrow={t('values.eyebrow')}
        tone="muted"
        containerSize="xl"
      >
        <FeatureList
          variant="cards"
          items={[
            { icon: 'flower', title: t('values.season.title'), text: t('values.season.text') },
            { icon: 'mapPin', title: t('values.local.title'), text: t('values.local.text') },
            { icon: 'gift', title: t('values.handmade.title'), text: t('values.handmade.text') },
            { icon: 'heart', title: t('values.care.title'), text: t('values.care.text') },
          ]}
        />
      </Section>

      <MediaText
        reverse
        eyebrow={t('studio.eyebrow')}
        title={t('studio.title')}
        image={{ src: content.studioImage.src, alt: content.studioImage.alt[locale] }}
      >
        <p>{t('studio.p1')}</p>
        <p>{t('studio.p2')}</p>
      </MediaText>

      <CtaBanner
        tone="soft"
        title={t('cta.title')}
        description={t('cta.description', {
          address: siteConfig.location.streetAddress,
          city,
        })}
        actions={
          <>
            <Link href="/contact" className={buttonStyles({ size: 'lg' })}>
              {t('cta.contact')}
            </Link>
            <Link href="/shop" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
              {t('cta.shop')}
            </Link>
          </>
        }
      />
    </>
  );
}

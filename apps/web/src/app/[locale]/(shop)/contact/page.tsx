import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader } from '@/components/layout';
import { getSiteConfig } from '@/lib/data';
import { ContactView } from '@/features/contact/components/ContactView';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';
import { buildMetadata } from '@/lib/seo/metadata';

type ContactPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact' });
  const city = siteConfig.location.city[locale];
  return buildMetadata({
    locale,
    href: '/contact',
    title: t('metaTitle', { city }),
    description: t('description', { city }),
  });
}

export default async function ContactPage({ params }: ContactPageProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('contact');
  const tCrumbs = await getTranslations('breadcrumbs');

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
      <ContactView />
    </>
  );
}

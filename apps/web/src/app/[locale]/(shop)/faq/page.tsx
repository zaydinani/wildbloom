import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader, Section } from '@/components/layout';
import { CtaBanner } from '@/components/sections';
import { JsonLd } from '@/components/seo/JsonLd';
import { Accordion, buttonStyles, Icon } from '@/components/ui';
import { getSiteConfig } from '@/lib/data';
import { getFaq } from '@/features/faq/getFaq';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { faqJsonLd } from '@/lib/seo/jsonLd';
import { buildMetadata } from '@/lib/seo/metadata';
import { whatsappUrl } from '@/lib/whatsapp';

type FaqPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: FaqPageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'faq' });
  const city = siteConfig.location.city[locale];
  return buildMetadata({
    locale,
    href: '/faq',
    title: t('metaTitle', { city }),
    description: t('description', { city }),
  });
}

export default async function FaqPage({ params }: FaqPageProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('faq');
  const tCrumbs = await getTranslations('breadcrumbs');
  const tWhatsapp = await getTranslations('whatsapp');
  const groups = await getFaq(locale);

  return (
    <>
      <JsonLd data={faqJsonLd(groups.flatMap((group) => group.items))} />
      <PageHeader
        title={t('title')}
        description={t('description', { city: siteConfig.location.city[locale] })}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('title') },
        ]}
      />
      {groups.map((group) => (
        <Section key={group.id} id={group.id} title={group.title} spacing="sm" containerSize="md">
          <Accordion
            headingLevel={3}
            items={group.items.map((item) => ({
              id: `${group.id}-${item.id}`,
              title: item.question,
              content: <p>{item.answer}</p>,
            }))}
          />
        </Section>
      ))}
      <CtaBanner
        tone="soft"
        title={t('cta.title')}
        description={t('cta.description')}
        actions={
          <>
            <a
              href={whatsappUrl({
                phone: siteConfig.contact.whatsapp,
                message: tWhatsapp('defaultMessage', { name: siteConfig.name }),
              })}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ size: 'lg' })}
            >
              <Icon name="whatsapp" size="sm" />
              {t('cta.whatsapp')}
            </a>
            <Link href="/contact" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
              {t('cta.contact')}
            </Link>
          </>
        }
      />
    </>
  );
}

import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader, Section } from '@/components/layout';
import { CtaBanner, FeatureList } from '@/components/sections';
import { buttonStyles } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { DeliverySlotList } from '@/features/delivery/components/DeliverySlotList';
import { DeliveryZoneList } from '@/features/delivery/components/DeliveryZoneList';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { buildMetadata } from '@/lib/seo/metadata';

type DeliveryPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: DeliveryPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'deliveryPage' });
  const city = siteConfig.location.city[locale];
  const cutoff = formatTimeOfDay(siteConfig.delivery.sameDayCutoff, locale);
  return buildMetadata({
    locale,
    href: '/delivery',
    title: t('metaTitle', { city }),
    description: t('description', { city, cutoff }),
  });
}

export default async function DeliveryPage({ params }: DeliveryPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('deliveryPage');
  const tCrumbs = await getTranslations('breadcrumbs');
  const { delivery, location } = siteConfig;
  const city = location.city[locale];
  const cutoff = formatTimeOfDay(delivery.sameDayCutoff, locale);
  const threshold = delivery.freeDeliveryThreshold;

  return (
    <>
      <PageHeader
        title={t('title', { city })}
        description={t('description', { city, cutoff })}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('breadcrumb') },
        ]}
      />

      <Section containerSize="xl" spacing="sm">
        <FeatureList
          variant="cards"
          headingLevel={2}
          items={[
            {
              icon: 'clock',
              title: t('promise.sameDay.title'),
              text: t('promise.sameDay.text', { cutoff }),
            },
            {
              icon: 'calendar',
              title: t('promise.ahead.title'),
              text: t('promise.ahead.text', { days: delivery.maxDaysAhead }),
            },
            { icon: 'phone', title: t('promise.call.title'), text: t('promise.call.text') },
            { icon: 'gift', title: t('promise.card.title'), text: t('promise.card.text') },
          ]}
        />
      </Section>

      <Section
        eyebrow={t('zones.eyebrow')}
        title={t('zones.title', { city })}
        description={[
          t('zones.description'),
          threshold !== null ? t('zones.free', { amount: formatMoney(threshold, locale) }) : null,
        ]
          .filter(Boolean)
          .join(' ')}
        containerSize="xl"
      >
        <DeliveryZoneList />
      </Section>

      <Section
        eyebrow={t('slots.eyebrow')}
        title={t('slots.title')}
        description={t('slots.description')}
        containerSize="xl"
        tone="muted"
      >
        <DeliverySlotList />
      </Section>

      <Section eyebrow={t('steps.eyebrow')} title={t('steps.title')} containerSize="xl">
        <FeatureList
          items={[
            { icon: 'bag', title: t('steps.order.title'), text: t('steps.order.text') },
            { icon: 'phone', title: t('steps.confirm.title'), text: t('steps.confirm.text') },
            { icon: 'flower', title: t('steps.prepare.title'), text: t('steps.prepare.text') },
            { icon: 'truck', title: t('steps.deliver.title'), text: t('steps.deliver.text') },
          ]}
        />
      </Section>

      <CtaBanner
        tone="soft"
        title={t('cta.title')}
        description={t('cta.description')}
        actions={
          <>
            <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
              {t('cta.shop')}
            </Link>
            <Link href="/faq" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
              {t('cta.faq')}
            </Link>
          </>
        }
      />
    </>
  );
}

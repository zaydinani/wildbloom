import { useLocale, useTranslations } from 'next-intl';
import { FeatureList } from '@/components/sections';
import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';
import { formatTimeOfDay } from '@/lib/format/time';
import { deliveryPriceValues } from '../../deliveryPrice';

export type DeliveryHighlightsProps = {
  className?: string;
};

/** Same-day cutoff, delivery price and time slots, all read from site.config. */
export function DeliveryHighlights({ className }: DeliveryHighlightsProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations('delivery.highlights');
  const { delivery } = siteConfig;
  const city = delivery.city[locale];
  const price = deliveryPriceValues(locale);

  return (
    <FeatureList
      variant="cards"
      columns={3}
      className={className}
      items={[
        {
          icon: 'clock',
          title: t('sameDay.title'),
          text: t('sameDay.text', { cutoff: formatTimeOfDay(delivery.sameDayCutoff, locale) }),
        },
        {
          icon: 'truck',
          title: price.kind === 'free' ? t('fee.freeTitle') : t('fee.title', { fee: price.fee }),
          text:
            price.kind === 'free'
              ? t('fee.freeText', { city })
              : price.kind === 'freeAbove'
                ? t('fee.freeAboveText', { city, amount: price.amount })
                : t('fee.fixedText', { city }),
        },
        {
          icon: 'calendar',
          title: t('slots.title'),
          text: t('slots.text', {
            count: delivery.timeSlots.length,
            days: delivery.maxDaysAhead,
          }),
        },
      ]}
    />
  );
}

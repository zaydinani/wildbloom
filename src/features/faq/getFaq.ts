import { getTranslations } from 'next-intl/server';
import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';
import { deliveryFeeRange } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import type messages from '@/messages/fr.json';

type FaqGroups = (typeof messages)['faq']['groups'];

/**
 * FAQ structure: groups and their questions, in display order.
 * The text lives in messages/*.json under "faq.groups.<group>.items.<id>".
 * To add a question, add its id here and its question/answer in every messages file.
 */
const structure: { [G in keyof FaqGroups]: (keyof FaqGroups[G]['items'])[] } = {
  order: ['howTo', 'sameDay', 'custom', 'change'],
  delivery: ['zones', 'slots', 'absent', 'abroad'],
  payment: ['methods', 'when'],
  flowers: ['fresh', 'care', 'substitution', 'card'],
};

export interface FaqGroup {
  id: string;
  title: string;
  items: { id: string; question: string; answer: string }[];
}

/** FAQ groups with answers filled in from site.config (city, cutoff, fees…). */
export async function getFaq(locale: Locale): Promise<FaqGroup[]> {
  const t = await getTranslations({ locale, namespace: 'faq.groups' });
  // Keys are checked by `structure` above; built as template strings they lose that typing.
  const translate = t as unknown as (
    key: string,
    values: Record<string, string | number>,
  ) => string;
  const { delivery, location, contact } = siteConfig;
  const fees = deliveryFeeRange(delivery.zones);
  const values = {
    city: location.city[locale],
    cutoff: formatTimeOfDay(delivery.sameDayCutoff, locale),
    zones: delivery.zones.map((zone) => zone.name[locale]).join(', '),
    minFee: formatMoney(fees.min, locale),
    maxFee: formatMoney(fees.max, locale),
    slots: delivery.timeSlots
      .map(
        (slot) => `${formatTimeOfDay(slot.start, locale)} – ${formatTimeOfDay(slot.end, locale)}`,
      )
      .join(', '),
    days: delivery.maxDaysAhead,
    phone: contact.phone,
    name: siteConfig.name,
  };

  return (Object.keys(structure) as (keyof FaqGroups)[]).map((group) => ({
    id: group,
    title: t(`${group}.title`),
    items: (structure[group] as string[]).map((id) => ({
      id,
      question: translate(`${group}.items.${id}.question`, values),
      answer: translate(`${group}.items.${id}.answer`, values),
    })),
  }));
}

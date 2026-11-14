import type { DeliveryPricing } from '@wildbloom/shared';
import type { Locale } from '@/i18n/locales';
import { formatMoney } from '@/lib/format/money';

export type DeliveryPriceKind = 'free' | 'freeAbove' | 'fixed';

/**
 * Values for the "delivery.price" message, which reads "30 MAD",
 * "30 MAD, free on orders of 500 MAD or more" or "free" depending on the shop's settings.
 */
export function deliveryPriceValues(locale: Locale, { fee, freeAbove }: DeliveryPricing) {
  const kind: DeliveryPriceKind = fee.amount === 0 ? 'free' : freeAbove ? 'freeAbove' : 'fixed';
  return {
    kind,
    fee: formatMoney(fee, locale),
    amount: freeAbove ? formatMoney(freeAbove, locale) : '',
  };
}

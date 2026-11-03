'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatDeliveryDate } from '@/features/delivery/schedule';
import { intlLocale } from '@/i18n/locales';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import type { Order } from '@/lib/orders';

/** Plain-text order recap, for sending to the shop on WhatsApp. */
export function useOrderMessage() {
  const locale = useLocale();
  const t = useTranslations('confirmation.whatsapp');
  const tSizes = useTranslations('product.sizes');

  return (order: Order) => {
    const items = order.lines
      .map((line) => {
        const details = [
          line.showSize ? tSizes(line.size) : null,
          ...line.addOns.map((addOn) => `+ ${addOn.name[locale]}`),
        ].filter(Boolean);
        return `• ${line.quantity} × ${line.name[locale]}${details.length ? ` (${details.join(', ')})` : ''}`;
      })
      .join('\n');

    return t('message', {
      number: order.number,
      items,
      date: formatDeliveryDate(order.delivery.date, intlLocale[locale]),
      slot: `${formatTimeOfDay(order.delivery.slot.start, locale)} – ${formatTimeOfDay(order.delivery.slot.end, locale)}`,
      zone: order.delivery.zoneName[locale],
      address: order.delivery.address,
      recipient: `${order.delivery.recipient.name} (${order.delivery.recipient.phone})`,
      total: formatMoney(order.total, locale),
      customer: `${order.customer.fullName} (${order.customer.phone})`,
    });
  };
}

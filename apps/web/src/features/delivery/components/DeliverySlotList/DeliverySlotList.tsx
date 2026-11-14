import { getLocale } from 'next-intl/server';
import { Icon } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { getSiteConfig } from '@/lib/data';
import { formatTimeOfDay } from '@/lib/format/time';
import clsx from 'clsx';
import styles from './DeliverySlotList.module.scss';

export type DeliverySlotListProps = {
  className?: string;
};

/** Delivery time slots from the shop's settings, as chips. */
export async function DeliverySlotList({ className }: DeliverySlotListProps) {
  const locale = (await getLocale()) as Locale;
  const siteConfig = await getSiteConfig();

  return (
    <ul className={clsx(styles.deliverySlotList, className)}>
      {siteConfig.delivery.timeSlots.map((slot) => (
        <li key={slot.id} className={styles.deliverySlotListSlot}>
          <Icon name="clock" size="sm" />
          {formatTimeOfDay(slot.start, locale)} – {formatTimeOfDay(slot.end, locale)}
        </li>
      ))}
    </ul>
  );
}

import { useLocale } from 'next-intl';
import { Icon } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { formatTimeOfDay } from '@/lib/format/time';
import clsx from 'clsx';
import styles from './DeliverySlotList.module.scss';

export type DeliverySlotListProps = {
  className?: string;
};

/** Delivery time slots from site.config, as chips. */
export function DeliverySlotList({ className }: DeliverySlotListProps) {
  const locale = useLocale();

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

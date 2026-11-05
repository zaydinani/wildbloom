import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import { formatMoney } from '@/lib/format/money';
import { cn } from '@/lib/utils/cn';
import styles from './DeliveryZoneList.module.scss';

export interface DeliveryZoneListProps {
  className?: string;
}

/** Delivery neighbourhoods and their fees, straight from site.config. */
export function DeliveryZoneList({ className }: DeliveryZoneListProps) {
  const locale = useLocale();
  const t = useTranslations('delivery');

  return (
    <ul className={cn(styles.deliveryZoneList, className)}>
      {siteConfig.delivery.zones.map((zone) => (
        <li key={zone.id} className={styles.deliveryZoneListZone}>
          <span className={styles.deliveryZoneListName}>
            <Icon name="mapPin" size="sm" />
            {zone.name[locale]}
          </span>
          <span className={styles.deliveryZoneListFee}>
            {zone.fee === 0 ? t('free') : formatMoney(zone.fee, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

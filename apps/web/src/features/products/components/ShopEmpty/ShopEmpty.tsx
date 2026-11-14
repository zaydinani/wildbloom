import { useTranslations } from 'next-intl';
import { buttonStyles, Icon } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import styles from './ShopEmpty.module.scss';

/** Shown when no product matches the filters. */
export function ShopEmpty() {
  const t = useTranslations('shop.empty');

  return (
    <div className={styles.shopEmpty}>
      <span className={styles.shopEmptyIcon}>
        <Icon name="flower" size="lg" />
      </span>
      <h2 className={styles.shopEmptyTitle}>{t('title')}</h2>
      <p className={styles.shopEmptyText}>{t('text')}</p>
      <Link href="/shop" className={buttonStyles({ variant: 'outline' })}>
        {t('action')}
      </Link>
    </div>
  );
}

import { useTranslations } from 'next-intl';
import { buttonStyles, Icon } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import styles from './ShopEmpty.module.css';

/** Shown when no product matches the filters. */
export function ShopEmpty() {
  const t = useTranslations('shop.empty');

  return (
    <div className={styles.root}>
      <span className={styles.icon}>
        <Icon name="flower" size="lg" />
      </span>
      <h2 className={styles.title}>{t('title')}</h2>
      <p className={styles.text}>{t('text')}</p>
      <Link href="/shop" className={buttonStyles({ variant: 'outline' })}>
        {t('action')}
      </Link>
    </div>
  );
}

import { useTranslations } from 'next-intl';
import { buttonStyles, Icon } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import styles from './NotFoundHero.module.scss';

/** 404 message with links back into the shop. */
export function NotFoundHero() {
  const t = useTranslations('notFound');

  return (
    <section className={styles.notFoundHero}>
      <span className={styles.notFoundHeroIcon}>
        <Icon name="flower" size="lg" />
      </span>
      <p className={styles.notFoundHeroCode}>404</p>
      <h1 className={styles.notFoundHeroTitle}>{t('title')}</h1>
      <p className={styles.notFoundHeroText}>{t('text')}</p>
      <div className={styles.notFoundHeroActions}>
        <Link href="/" className={buttonStyles({ size: 'lg' })}>
          {t('home')}
        </Link>
        <Link href="/shop" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
          {t('shop')}
        </Link>
      </div>
    </section>
  );
}

import { useTranslations } from 'next-intl';
import { buttonStyles, Icon } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import styles from './NotFoundHero.module.css';

/** 404 message with links back into the shop. */
export function NotFoundHero() {
  const t = useTranslations('notFound');

  return (
    <section className={styles.root}>
      <span className={styles.icon}>
        <Icon name="flower" size="lg" />
      </span>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>{t('title')}</h1>
      <p className={styles.text}>{t('text')}</p>
      <div className={styles.actions}>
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

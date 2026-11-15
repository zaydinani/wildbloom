'use client';

import { useTranslations } from 'next-intl';
import { Alert, Button } from '@/components/ui';
import styles from './error.module.scss';

/** The dashboard failed to load, usually because the API can't be reached. */
export default function AdminError({ reset }: { reset: () => void }) {
  const t = useTranslations('admin.error');
  return (
    <main id="main" className={styles.adminError}>
      <Alert variant="danger" title={t('title')}>
        {t('text')}
      </Alert>
      <Button variant="outline" onClick={reset}>
        {t('retry')}
      </Button>
    </main>
  );
}

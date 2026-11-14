'use client';

import { useTranslations } from 'next-intl';
import { buttonStyles } from '@/components/ui';
import { ErrorView } from '@/features/shell/ErrorView';
import { Link } from '@/i18n/navigation';

/** Catches errors in a page. The header and footer stay in place. */
export default function PageError({ reset }: { reset: () => void }) {
  const t = useTranslations('errors');

  return (
    <ErrorView
      title={t('title')}
      text={t('text')}
      retryLabel={t('retry')}
      onRetry={reset}
      homeLink={
        <Link href="/" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
          {t('home')}
        </Link>
      }
    />
  );
}

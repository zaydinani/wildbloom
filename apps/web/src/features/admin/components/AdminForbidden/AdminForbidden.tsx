import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { Alert } from '@/components/ui';
import type { AdminSectionKey } from '@/config/adminNav';
import type { Locale } from '@/i18n/locales';

export type AdminForbiddenProps = { locale: Locale; section: AdminSectionKey };

/** What an owner-only page shows a STAFF member who opens it by URL. */
export async function AdminForbidden({ locale, section }: AdminForbiddenProps) {
  const t = await getTranslations({ locale, namespace: 'admin' });
  return (
    <>
      <AdminPageHeader title={t(`nav.${section}`)} />
      <Alert variant="warning" title={t('forbidden.title')}>
        {t('forbidden.text')}
      </Alert>
    </>
  );
}

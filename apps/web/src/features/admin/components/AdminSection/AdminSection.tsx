import type { Role } from '@wildbloom/shared';
import { hasRole } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { Alert } from '@/components/ui';
import type { AdminSectionKey } from '@/config/adminNav';
import type { Locale } from '@/i18n/locales';
import { requireAdmin } from '@/lib/admin-api/session';

export type AdminSectionProps = {
  locale: Locale;
  section: AdminSectionKey;
  /** Lowest role allowed (OWNER sections refuse STAFF even by direct URL). */
  role?: Role;
};

/**
 * A dashboard section not built yet: its title and a "coming soon" note, behind
 * the same access checks as the real pages will be.
 */
export async function AdminSection({ locale, section, role = 'STAFF' }: AdminSectionProps) {
  const user = await requireAdmin(locale);
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (!hasRole(user, role)) {
    return (
      <>
        <AdminPageHeader title={t(`nav.${section}`)} />
        <Alert variant="warning" title={t('forbidden.title')}>
          {t('forbidden.text')}
        </Alert>
      </>
    );
  }

  return (
    <>
      <AdminPageHeader title={t(`nav.${section}`)} />
      <Alert variant="info" title={t('comingSoon.title')}>
        {t('comingSoon.text')}
      </Alert>
    </>
  );
}

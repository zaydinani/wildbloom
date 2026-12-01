import type { Metadata } from 'next';
import { hasRole, type AdminStoreSettings } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { AdminForbidden } from '@/features/admin/components/AdminForbidden';
import { StoreSettingsForm } from '@/features/admin/settings/StoreSettingsForm';
import type { Locale } from '@/i18n/locales';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';

type PageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('settings') };
}

/** The shop's name, city, address, contact details and opening hours (owner only). */
export default async function SettingsPage({ params }: PageProps) {
  const { locale } = await params;
  const user = await requireAdmin(locale);
  if (!hasRole(user, 'OWNER')) return <AdminForbidden locale={locale} section="settings" />;
  const { settings } = await adminServerGet<{ settings: AdminStoreSettings }>('/admin/settings');
  const t = await getTranslations({ locale, namespace: 'admin.settings' });
  return (
    <>
      <AdminPageHeader title={t('title')} description={t('description')} />
      <StoreSettingsForm settings={settings} />
    </>
  );
}

import type { Metadata } from 'next';
import { hasRole, type AdminDeliverySettings } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { AdminForbidden } from '@/features/admin/components/AdminForbidden';
import { DeliveryRulesForm } from '@/features/admin/settings/DeliveryRulesForm';
import { TimeSlotsEditor } from '@/features/admin/settings/TimeSlotsEditor';
import type { Locale } from '@/i18n/locales';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import styles from '../settings.module.scss';

type PageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('delivery') };
}

/** Delivery fee, free-delivery threshold, scheduling rules and time slots (owner only). */
export default async function DeliveryPage({ params }: PageProps) {
  const { locale } = await params;
  const user = await requireAdmin(locale);
  if (!hasRole(user, 'OWNER')) return <AdminForbidden locale={locale} section="delivery" />;
  const settings = await adminServerGet<AdminDeliverySettings>('/admin/delivery');
  const t = await getTranslations({ locale, namespace: 'admin.delivery' });
  return (
    <>
      <AdminPageHeader title={t('title')} description={t('description')} />
      <div className={styles.settingsPage}>
        <DeliveryRulesForm key={JSON.stringify(settings.rules)} settings={settings} />
        <TimeSlotsEditor slots={settings.slots} />
      </div>
    </>
  );
}

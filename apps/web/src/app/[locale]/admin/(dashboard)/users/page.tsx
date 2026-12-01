import type { Metadata } from 'next';
import { hasRole, type AdminItems, type AdminUser } from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { AdminForbidden } from '@/features/admin/components/AdminForbidden';
import { UsersManager } from '@/features/admin/users/UsersManager';
import type { Locale } from '@/i18n/locales';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';

type PageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('users') };
}

/** Dashboard accounts (owner only). */
export default async function UsersPage({ params }: PageProps) {
  const { locale } = await params;
  const user = await requireAdmin(locale);
  if (!hasRole(user, 'OWNER')) return <AdminForbidden locale={locale} section="users" />;
  const { items } = await adminServerGet<AdminItems<AdminUser>>('/admin/users');
  const t = await getTranslations({ locale, namespace: 'admin.users' });
  return (
    <>
      <AdminPageHeader title={t('title')} description={t('description')} />
      <UsersManager users={items} currentUserId={user.id} />
    </>
  );
}

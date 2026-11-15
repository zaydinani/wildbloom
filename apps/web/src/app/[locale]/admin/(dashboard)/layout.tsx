import type { ReactNode } from 'react';
import { Logo } from '@/components/layout';
import { AdminShell } from '@/features/admin/components/AdminShell';
import type { Locale } from '@/i18n/locales';
import { requireAdmin } from '@/lib/admin-api/session';

type DashboardLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * Signed-in dashboard frame. It checks the session to show the user, but each
 * page checks again: a layout is not re-run on client navigation.
 */
export default async function DashboardLayout({ children, params }: DashboardLayoutProps) {
  // The root layout already rejected unknown locales.
  const locale = (await params).locale as Locale;
  const user = await requireAdmin(locale);
  return (
    <AdminShell user={user} brand={<Logo />}>
      {children}
    </AdminShell>
  );
}

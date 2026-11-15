import type { AuthUser } from '@wildbloom/shared';
import type { Locale } from '@/i18n/locales';
import { redirect } from '@/i18n/navigation';
import { getAdminUser } from './server';

/**
 * The dashboard's access check (the "data access layer" Next.js recommends):
 * every dashboard page calls it, because a layout alone doesn't re-run on client
 * navigation. Signed out → login page. The API checks the session again on
 * every data request, so this is not the only line of defence.
 */
export async function requireAdmin(locale: Locale): Promise<AuthUser> {
  const user = await getAdminUser();
  if (!user) return redirect({ href: '/admin/login', locale });
  return user;
}

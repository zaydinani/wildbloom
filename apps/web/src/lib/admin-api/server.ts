import { cache } from 'react';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, type AuthUser } from '@wildbloom/shared';
import { serverApiUrl } from '@/config/dataSource';
import { toApiError, unavailable } from './errors';

/*
 * Server-side calls to the API on behalf of the signed-in user (dashboard
 * pages). The browser sends the API's httpOnly session cookie to this site too
 * (same site: localhost in development, a shared parent domain set with the
 * API's COOKIE_DOMAIN in production); it is forwarded as is. Nothing here
 * decodes or trusts the token: the API checks it on every request.
 */

async function sessionCookie(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** GET an admin API resource as the current user. Throws AdminApiError (401 when signed out). */
export async function adminServerGet<T>(path: string): Promise<T> {
  if (!serverApiUrl) throw unavailable();
  const token = await sessionCookie();
  let response: Response;
  try {
    response = await fetch(`${serverApiUrl}/api${path}`, {
      headers: token ? { Cookie: `${SESSION_COOKIE}=${token}` } : undefined,
      // Per-user data: never cached between requests.
      cache: 'no-store',
    });
  } catch (error) {
    throw unavailable(error);
  }
  if (!response.ok) throw await toApiError(response);
  return (await response.json()) as T;
}

/**
 * The signed-in dashboard user, or null. Asked once per render (React cache),
 * however many layouts and pages call it.
 */
export const getAdminUser = cache(async (): Promise<AuthUser | null> => {
  if (!(await sessionCookie())) return null;
  try {
    return (await adminServerGet<{ user: AuthUser }>('/auth/me')).user;
  } catch (error) {
    if (error instanceof Error && 'status' in error && error.status === 401) return null;
    throw error;
  }
});

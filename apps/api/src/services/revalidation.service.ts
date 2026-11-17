import type { RevalidateTag } from '@wildbloom/shared';
import { env } from '../config/env';
import { logger } from '../lib/logger';

/**
 * Asks the storefront to refresh its cached pages for `tags` after an edit, so
 * shoppers see the change right away. Waits for the answer (at most 5 s) so
 * the shop is up to date when the dashboard hears back, but never fails the
 * edit itself: the storefront also refreshes on its own every hour.
 * Off while REVALIDATE_SECRET is not set.
 */
export async function revalidateStorefront(tags: RevalidateTag[]): Promise<void> {
  if (!env.REVALIDATE_SECRET) return;
  try {
    const response = await fetch(env.WEB_REVALIDATE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.REVALIDATE_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      logger.warn({ status: response.status, tags }, 'Storefront revalidation refused');
    }
  } catch (error) {
    logger.warn({ err: error, tags }, 'Storefront revalidation failed');
  }
}

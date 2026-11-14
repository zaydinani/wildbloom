import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidateRequestSchema } from '@wildbloom/shared';
import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

/*
 * POST /api/revalidate
 *   Authorization: Bearer <REVALIDATE_SECRET>
 *   { "tags": ["products", "categories", "settings"] }
 *
 * Expires the cached API data for those tags, so the next visit shows the
 * change. Called by the API/dashboard after an edit. Disabled (404) while
 * REVALIDATE_SECRET is not set.
 */

const error = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status });

/** Compares two secrets in constant time (hashing first makes the lengths equal). */
function sameSecret(given: string, expected: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return error(404, 'NOT_FOUND', 'Revalidation is not enabled.');

  const given = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!sameSecret(given, secret)) return error(401, 'UNAUTHENTICATED', 'Invalid secret.');

  const parsed = revalidateRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return error(
      400,
      'VALIDATION_ERROR',
      'Send { "tags": ["products" | "categories" | "settings"] }.',
    );
  }

  // Called from outside a Server Action: expire now rather than serve stale data once more.
  for (const tag of parsed.data.tags) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ revalidated: parsed.data.tags });
}

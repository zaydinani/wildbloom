import { isWeakSecret } from '@wildbloom/shared';
import { z } from 'zod';

/*
 * Where the shop's data comes from. Server-side only: these variables are not
 * sent to the browser (client code gets the mode through useSiteConfig()).
 *
 *   DATA_SOURCE=mock  the files in src/data (default: the demo runs with no backend)
 *   DATA_SOURCE=api   the Wildbloom API (apps/api), at API_URL
 *
 * On Vercel the API is a second service of the same project (vercel.json):
 * Vercel injects API_URL (a service binding, at runtime only, not during the
 * build), and browsers reach the API on the same domain under /api, so
 * NEXT_PUBLIC_API_URL can stay unset there.
 */

const onVercel = Boolean(process.env.VERCEL);

export type DataSource = 'mock' | 'api';

const env = z
  .object({
    DATA_SOURCE: z.enum(['mock', 'api']).default('mock'),
    // Server-to-server address of the API; defaults to the public one.
    API_URL: z.url().optional(),
    NEXT_PUBLIC_API_URL: z.url().optional(),
    // Protects POST /api/revalidate; empty disables the route.
    REVALIDATE_SECRET: z.string().optional(),
  })
  .refine(
    (value) =>
      value.DATA_SOURCE === 'mock' || onVercel || value.API_URL || value.NEXT_PUBLIC_API_URL,
    {
      message: 'DATA_SOURCE=api needs NEXT_PUBLIC_API_URL (or API_URL) in apps/web/.env.local.',
      path: ['NEXT_PUBLIC_API_URL'],
    },
  )
  // A production server refuses to start with a guessable revalidation secret.
  .refine(
    (value) =>
      process.env.NODE_ENV !== 'production' ||
      !value.REVALIDATE_SECRET ||
      (value.REVALIDATE_SECRET.length >= 16 && !isWeakSecret(value.REVALIDATE_SECRET)),
    {
      message: 'REVALIDATE_SECRET must be 16+ random characters (not the example) in production.',
      path: ['REVALIDATE_SECRET'],
    },
  )
  .parse({
    DATA_SOURCE: process.env.DATA_SOURCE || undefined,
    API_URL: process.env.API_URL || undefined,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || undefined,
    REVALIDATE_SECRET: process.env.REVALIDATE_SECRET || undefined,
  });

export const dataSource: DataSource = env.DATA_SOURCE;

/** Base URL the Next.js server uses to call the API, without a trailing slash. */
export const serverApiUrl = (env.API_URL ?? env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');

/**
 * Base URL the browser uses to call the API (checkout, dashboard), without a
 * trailing slash. Empty = the same domain as the page (Vercel services).
 */
export const publicApiUrl = (env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');

/** True when browsers reach the API on the page's own domain (Vercel, no NEXT_PUBLIC_API_URL). */
export const apiSameOrigin = onVercel && !env.NEXT_PUBLIC_API_URL;

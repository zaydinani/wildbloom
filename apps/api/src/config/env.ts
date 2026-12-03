import 'dotenv/config';
import { isWeakSecret } from '@wildbloom/shared';
import { z } from 'zod';

/*
 * Environment, checked once at startup. A missing or invalid value stops the API
 * with a clear message instead of failing later on the first request that needs it.
 */

const unitSeconds = { s: 1, m: 60, h: 3600, d: 86_400 } as const;

/** Sessions last at most this long, whatever JWT_EXPIRES_IN says. */
const MAX_SESSION_SECONDS = 30 * 86_400;

/** An optional value where an empty string ("KEY=" in .env) means unset. */
const optional = <T extends z.ZodType<unknown, string>>(schema: T) =>
  z
    .string()
    .optional()
    .transform((value) => value || undefined)
    .pipe(schema.optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    WEB_ORIGIN: z.url().default('http://localhost:3000'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    /** All /api requests allowed per IP every 15 minutes. */
    GENERAL_RATE_LIMIT: z.coerce.number().int().min(1).max(100_000).default(300),
    /** Login / password-change attempts and orders allowed per IP every 15 minutes. */
    STRICT_RATE_LIMIT: z.coerce.number().int().min(1).max(1000).default(10),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'Use a postgresql:// connection string.'),
    // Signs the session tokens. Anyone who knows it can sign in as any user.
    JWT_SECRET: z.string().min(32, 'Use at least 32 random characters.'),
    /** Optional cookie domain, e.g. ".shop.com" when the API is on api.shop.com. Empty = unset. */
    COOKIE_DOMAIN: z
      .string()
      .optional()
      .transform((value) => value || undefined)
      .pipe(
        z
          .string()
          .regex(/^\.?[a-z0-9-]+(\.[a-z0-9-]+)+$/i, 'Use a domain such as .your-shop.com.')
          .optional(),
      ),
    /** How long a session lasts, e.g. "7d" or "12h". Parsed to seconds. */
    JWT_EXPIRES_IN: z
      .string()
      .default('7d')
      .pipe(
        z.string().regex(/^[1-9]\d*[smhd]$/, 'Use a number and a unit: s, m, h or d (e.g. 7d).'),
      )
      // The regex guarantees the last character is one of the units.
      .transform(
        (value) =>
          Number(value.slice(0, -1)) * unitSeconds[value.slice(-1) as keyof typeof unitSeconds],
      )
      .pipe(z.number().max(MAX_SESSION_SECONDS, 'Sessions can last at most 30 days (30d).')),
    /** Public address of this API (links to uploaded images). Default: http://localhost:API_PORT. */
    API_PUBLIC_URL: optional(z.url()),
    /** Folder for uploaded images (served at /uploads). Default: apps/api/uploads. */
    UPLOADS_DIR: optional(z.string()),
    UPLOAD_MAX_MB: z.coerce.number().min(1).max(20).default(5),
    /** Same secret as the storefront's: lets the API refresh its cached pages after an edit. */
    REVALIDATE_SECRET: optional(z.string().min(16, 'Use at least 16 characters.')),
    /**
     * Optional internal address of the storefront. When set, revalidation calls
     * it directly. (Not a Vercel binding: Vercel refuses two services binding
     * each other, so on Vercel the public WEB_ORIGIN/api/revalidate is used.)
     */
    WEB_URL: optional(z.url()),
    /** The storefront's revalidation route. Default: WEB_URL or WEB_ORIGIN + /api/revalidate. */
    WEB_REVALIDATE_URL: optional(z.url()),
    /** How order emails leave: console (logged, default) or smtp. */
    MAIL_DRIVER: z.enum(['console', 'smtp']).default('console'),
    /** Sender of order emails, e.g. "Wildbloom <commandes@your-shop.com>". */
    MAIL_FROM: optional(z.string().min(3)),
    SMTP_HOST: optional(z.string()),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    /** true only for port 465 (TLS from the start); 587 upgrades with STARTTLS. */
    SMTP_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    SMTP_USER: optional(z.string()),
    SMTP_PASSWORD: optional(z.string()),
  })
  .refine((env) => env.MAIL_DRIVER !== 'smtp' || (env.SMTP_HOST && env.MAIL_FROM), {
    path: ['MAIL_DRIVER'],
    message: 'MAIL_DRIVER=smtp needs SMTP_HOST and MAIL_FROM.',
  })
  .refine((env) => !env.SMTP_USER === !env.SMTP_PASSWORD, {
    path: ['SMTP_USER'],
    message: 'Set SMTP_USER and SMTP_PASSWORD together (or neither).',
  })
  // Production refuses placeholders and settings that only make sense locally.
  .superRefine((env, context) => {
    if (env.NODE_ENV !== 'production') return;
    const problem = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message });
    if (isWeakSecret(env.JWT_SECRET)) {
      problem('JWT_SECRET', 'Set a real random secret in production (not the example value).');
    }
    if (!env.REVALIDATE_SECRET) {
      problem(
        'REVALIDATE_SECRET',
        'Required in production, or dashboard edits reach the shop late.',
      );
    } else if (isWeakSecret(env.REVALIDATE_SECRET)) {
      problem('REVALIDATE_SECRET', 'Set a real random secret in production.');
    }
    if (!env.WEB_ORIGIN.startsWith('https://')) {
      problem('WEB_ORIGIN', 'Use the shop’s https:// address in production.');
    }
    if (!env.API_PUBLIC_URL) {
      problem('API_PUBLIC_URL', 'Required in production: image links would point to localhost.');
    } else if (!env.API_PUBLIC_URL.startsWith('https://')) {
      problem('API_PUBLIC_URL', 'Use the API’s https:// address in production.');
    }
  });

export type Env = z.infer<typeof envSchema> & {
  API_PUBLIC_URL: string;
  WEB_REVALIDATE_URL: string;
};

export function loadEnv(source: NodeJS.ProcessEnv): Env {
  // Hosts such as Render and Railway tell the app its port through PORT. Locally PORT
  // usually belongs to the storefront (both run from one terminal), so only honour it
  // in production, and only when API_PORT isn't set.
  const apiPort = source.API_PORT ?? (source.NODE_ENV === 'production' ? source.PORT : undefined);
  const result = envSchema.safeParse({ ...source, API_PORT: apiPort });
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  const data = result.data;
  return {
    ...data,
    API_PUBLIC_URL: (data.API_PUBLIC_URL ?? `http://localhost:${data.API_PORT}`).replace(/\/$/, ''),
    WEB_REVALIDATE_URL:
      data.WEB_REVALIDATE_URL ??
      `${(data.WEB_URL ?? data.WEB_ORIGIN).replace(/\/$/, '')}/api/revalidate`,
  };
}

export const env = loadEnv(process.env);

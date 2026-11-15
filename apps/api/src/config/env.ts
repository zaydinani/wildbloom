import 'dotenv/config';
import { z } from 'zod';

/*
 * Environment, checked once at startup. A missing or invalid value stops the API
 * with a clear message instead of failing later on the first request that needs it.
 */

const unitSeconds = { s: 1, m: 60, h: 3600, d: 86_400 } as const;

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    WEB_ORIGIN: z.url().default('http://localhost:3000'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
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
      ),
  })
  // The .env.example placeholder is fine locally but must never sign production sessions.
  .refine((env) => env.NODE_ENV !== 'production' || !env.JWT_SECRET.startsWith('replace-with'), {
    path: ['JWT_SECRET'],
    message: 'Set a real random secret in production.',
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv): Env {
  // Hosts such as Render and Railway tell the app its port through PORT. Locally PORT
  // usually belongs to the storefront (both run from one terminal), so only honour it
  // in production, and only when API_PORT isn't set.
  const apiPort = source.API_PORT ?? (source.NODE_ENV === 'production' ? source.PORT : undefined);
  const result = envSchema.safeParse({ ...source, API_PORT: apiPort });
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const env = loadEnv(process.env);

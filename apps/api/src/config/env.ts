import 'dotenv/config';
import { z } from 'zod';

/*
 * Environment, checked once at startup. A missing or invalid value stops the API
 * with a clear message instead of failing later on the first request that needs it.
 */

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.url().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'Use a postgresql:// connection string.'),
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

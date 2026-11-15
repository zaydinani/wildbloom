import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

/*
 * Recreates a throwaway database from scratch: drop, create, apply migrations,
 * seed. Used by the integration tests (<db>_test) and the dashboard e2e tests
 * (<db>_e2e), so every run starts from the same known data.
 *
 *   DATABASE_URL=postgresql://…/wildbloom_e2e SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… \
 *     npx tsx scripts/resetDatabase.ts
 */

const apiDir = fileURLToPath(new URL('..', import.meta.url));

/** `env` holds DATABASE_URL and the SEED_* variables. */
export async function resetDatabase(env: Record<string, string | undefined>) {
  const url = new URL(env.DATABASE_URL ?? '');
  const name = url.pathname.slice(1);
  // A guard against ever dropping the dev or production database.
  if (!/^[a-z0-9_]+_(test|e2e)$/.test(name)) {
    throw new Error(`Refusing to reset "${name}": the database name must end in _test or _e2e.`);
  }

  // Connect to the server's maintenance database to drop and create this one.
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new PrismaClient({
    adapter: new PrismaPg({ connectionString: adminUrl.toString() }),
  });
  try {
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.$disconnect();
  }

  const run = (command: string) =>
    execSync(command, { cwd: apiDir, env: { ...process.env, ...env }, stdio: 'pipe' });
  run('npx prisma migrate deploy');
  run('npx prisma db seed');
}

// Run directly: reset the database named by this process's environment.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await resetDatabase(process.env);
}

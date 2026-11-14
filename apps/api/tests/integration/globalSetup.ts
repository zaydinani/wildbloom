import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { testEnv } from './testEnv';

const apiDir = fileURLToPath(new URL('../..', import.meta.url));

/**
 * Recreates the test database from scratch: drop, create, apply migrations,
 * seed. Every run starts from the same known data.
 */
export default async function setup() {
  const testUrl = new URL(testEnv.DATABASE_URL);
  const name = testUrl.pathname.slice(1);
  // A guard against ever dropping the dev or production database.
  if (!/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(`Refusing to reset "${name}": the test database name must end in _test.`);
  }

  // Connect to the server's maintenance database to drop and create the test one.
  const adminUrl = new URL(testUrl);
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
    execSync(command, { cwd: apiDir, env: { ...process.env, ...testEnv }, stdio: 'pipe' });
  run('npx prisma migrate deploy');
  run('npx prisma db seed');
}

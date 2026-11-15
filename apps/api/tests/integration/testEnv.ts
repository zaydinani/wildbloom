import 'dotenv/config';

/*
 * Environment of the integration tests, shared by the vitest config (for the
 * test files) and globalSetup (which runs outside them and builds the database).
 *
 * The database is DATABASE_URL's with "_test" appended, so the dev data is never touched.
 */
const devUrl = process.env.DATABASE_URL;
if (!devUrl) {
  throw new Error('DATABASE_URL is not set: copy apps/api/.env.example to apps/api/.env.');
}
const testUrl = new URL(devUrl);
testUrl.pathname = `${testUrl.pathname}_test`;

export const testEnv = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  WEB_ORIGIN: 'http://localhost:3000',
  DATABASE_URL: testUrl.toString(),
  JWT_SECRET: 'integration-secret-that-is-at-least-32-chars',
  SEED_ADMIN_EMAIL: 'owner@wildbloom.test',
  SEED_ADMIN_PASSWORD: 'integration-password',
  SEED_STAFF_EMAIL: 'staff@wildbloom.test',
  SEED_STAFF_PASSWORD: 'integration-staff-password',
};

import 'dotenv/config';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
  // Uploaded test images go to the system temp folder, never to apps/api/uploads.
  STORAGE_DRIVER: 'local',
  UPLOAD_DIR: join(tmpdir(), 'wildbloom-integration-uploads'),
  UPLOAD_MAX_MB: '1',
  API_PUBLIC_URL: 'http://api.wildbloom.test',
  // The products tests listen here to check that writes ask the storefront to revalidate.
  REVALIDATE_SECRET: 'integration-revalidate-secret',
  WEB_REVALIDATE_URL: 'http://127.0.0.1:4599/api/revalidate',
};

import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/*
 * Settings of the dashboard e2e run: its own API on port 4100, its own storefront
 * build on port 3101, and a throwaway database recreated on every run. The
 * database server comes from apps/api/.env (DATABASE_URL), with "_e2e" appended
 * to its name, so the dev data is never touched.
 */

export const API_PORT = 4100;
export const WEB_PORT = 3101;
export const API_URL = `http://localhost:${API_PORT}`;
export const WEB_URL = `http://localhost:${WEB_PORT}`;

/** Accounts the seed creates in the e2e database. */
export const accounts = {
  owner: { email: 'owner@e2e.wildbloom.test', password: 'e2e-owner-password-123', name: 'Owner' },
  staff: { email: 'staff@e2e.wildbloom.test', password: 'e2e-staff-password-123', name: 'Staff' },
};

function devDatabaseUrl(): string {
  // Playwright loads its config as CommonJS here: __dirname, not import.meta.
  const envFile = path.join(__dirname, '../../../api/.env');
  try {
    const line = readFileSync(envFile, 'utf8')
      .split(/\r?\n/)
      .find((entry) => entry.startsWith('DATABASE_URL='));
    if (line) return line.slice('DATABASE_URL='.length).trim();
  } catch {
    // No apps/api/.env: the defaults from .env.example.
  }
  return 'postgresql://wildbloom:wildbloom@localhost:5432/wildbloom';
}

const databaseUrl = new URL(devDatabaseUrl());
databaseUrl.pathname = `${databaseUrl.pathname}_e2e`;

/** Shared by the API (which calls the storefront after writes) and the storefront build. */
export const REVALIDATE_SECRET = 'e2e-revalidate-secret-of-some-length';

/** Environment of the e2e API (and of the database reset). */
export const apiEnv = {
  NODE_ENV: 'development' as const,
  LOG_LEVEL: 'warn',
  API_PORT: String(API_PORT),
  WEB_ORIGIN: WEB_URL,
  DATABASE_URL: databaseUrl.toString(),
  JWT_SECRET: 'e2e-secret-that-is-at-least-32-characters',
  COOKIE_DOMAIN: '',
  // The suite (with the api-mode build and the accessibility pass) sends far more
  // requests and sign-ins from one IP than the production limits allow per 15 minutes.
  GENERAL_RATE_LIMIT: '5000',
  STRICT_RATE_LIMIT: '100',
  SEED_ADMIN_EMAIL: accounts.owner.email,
  SEED_ADMIN_PASSWORD: accounts.owner.password,
  SEED_STAFF_EMAIL: accounts.staff.email,
  SEED_STAFF_PASSWORD: accounts.staff.password,
  // Uploaded images go to the temp folder, not apps/api/uploads.
  STORAGE_DRIVER: 'local',
  UPLOAD_DIR: path.join(tmpdir(), 'wildbloom-e2e-uploads'),
  REVALIDATE_SECRET,
  WEB_REVALIDATE_URL: `${WEB_URL}/api/revalidate`,
};

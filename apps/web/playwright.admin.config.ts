import { defineConfig } from '@playwright/test';
import { API_PORT, API_URL, apiEnv, WEB_PORT, WEB_URL } from './tests/admin-e2e/env';

/*
 * Dashboard e2e tests (`npm run test:e2e:admin`): a real API and database, so
 * Docker must be running (`npm run db:up`). Separate from playwright.config.ts,
 * whose storefront journeys need no backend.
 */
export default defineConfig({
  testDir: './tests/admin-e2e',
  outputDir: './test-results/admin',
  globalSetup: './tests/admin-e2e/globalSetup.ts',
  // One database and a login rate limit shared by every test: run them one by one.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: WEB_URL,
    browserName: 'chromium',
    timezoneId: 'Africa/Casablanca',
    locale: 'fr-FR',
  },
  webServer: [
    {
      command: 'npx tsx src/server.ts',
      cwd: '../api',
      env: apiEnv,
      // Ready when listening: /api/health says 503 until globalSetup has created the database.
      port: API_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // Its own build, pointed at the e2e API (NEXT_PUBLIC_* values are fixed at build time).
      command: `npx next build && npx next start -p ${WEB_PORT}`,
      env: {
        DATA_SOURCE: 'mock',
        NEXT_PUBLIC_API_URL: API_URL,
        NEXT_PUBLIC_SITE_URL: WEB_URL,
      },
      port: WEB_PORT,
      reuseExistingServer: false,
      timeout: 600_000,
    },
  ],
});

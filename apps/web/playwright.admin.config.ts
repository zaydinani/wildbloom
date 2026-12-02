import { defineConfig } from '@playwright/test';
import { API_URL, apiEnv, REVALIDATE_SECRET, WEB_PORT, WEB_URL } from './tests/admin-e2e/env';

/*
 * Dashboard e2e tests (`npm run test:e2e:admin`): a real API and database, so
 * Docker must be running (`npm run db:up`). Separate from playwright.config.ts,
 * whose storefront journeys need no backend.
 *
 * The servers start one after the other: the API recreates its database first,
 * then the storefront is built in api mode against it (`next build` reads the
 * catalogue), so products created in the dashboard show up in the shop.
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
    // Content appears at once (no scroll-reveal animation), so checks and screenshots never catch it mid-way.
    contextOptions: { reducedMotion: 'reduce' },
    locale: 'fr-FR',
  },
  webServer: [
    {
      command: 'npx tsx scripts/resetDatabase.ts && npx tsx src/server.ts',
      cwd: '../api',
      env: apiEnv,
      // 200 only once the database answers.
      url: `${API_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // Its own build, pointed at the e2e API (NEXT_PUBLIC_* values are fixed at build time).
      command: `npx next build && npx next start -p ${WEB_PORT}`,
      env: {
        DATA_SOURCE: 'api',
        NEXT_PUBLIC_API_URL: API_URL,
        NEXT_PUBLIC_SITE_URL: WEB_URL,
        REVALIDATE_SECRET,
      },
      port: WEB_PORT,
      reuseExistingServer: false,
      timeout: 600_000,
    },
  ],
});

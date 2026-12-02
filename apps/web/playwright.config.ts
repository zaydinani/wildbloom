import { defineConfig } from '@playwright/test';

const port = 3100;

/*
 * Both suites run against a production build.
 *
 * - e2e: real customer journeys and accessibility checks (`npm run test:e2e`).
 * - visual: proves a refactor changed nothing on screen. Run `npm run build` first.
 *   Baselines are machine-specific, hence not committed: capture them on the code
 *   you want to compare against with `npm run test:visual:baseline`.
 */
export default defineConfig({
  outputDir: './test-results',
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  projects: [
    {
      name: 'e2e',
      testDir: './tests/e2e',
      timeout: 120_000,
    },
    {
      name: 'visual',
      testDir: './tests/visual',
      snapshotPathTemplate: '.visual-baseline/{arg}{ext}',
      timeout: 600_000,
    },
  ],
  expect: {
    // Near-exact. The browser's antialiasing varies between runs of identical code, and by up to
    // 2/255 per channel when an element gets its own positioning. Neither is visible.
    toHaveScreenshot: { maxDiffPixels: 30, threshold: 0.01, animations: 'disabled' },
  },
  use: {
    baseURL: `http://localhost:${port}`,
    browserName: 'chromium',
    timezoneId: 'Africa/Casablanca',
    // Content appears at once (no scroll-reveal animation), so checks and screenshots never catch it mid-way.
    contextOptions: { reducedMotion: 'reduce' },
    locale: 'fr-FR',
  },
  webServer: {
    command: `npx next start -p ${port}`,
    port,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});

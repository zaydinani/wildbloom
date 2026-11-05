import { defineConfig } from '@playwright/test';

const port = 3100;

/*
 * Visual regression suite. It runs against a production build, so run
 * `npm run build` first. Baselines are machine-specific, hence not committed:
 * capture them on the unchanged code with `npm run test:visual:baseline`.
 */
export default defineConfig({
  testDir: './tests/visual',
  snapshotPathTemplate: '.visual-baseline/{arg}{ext}',
  outputDir: './test-results',
  timeout: 600_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  expect: {
    // Near-exact: the browser's corner antialiasing varies by a few pixels between runs of identical code.
    toHaveScreenshot: { maxDiffPixels: 30, threshold: 0, animations: 'disabled' },
  },
  use: {
    baseURL: `http://localhost:${port}`,
    browserName: 'chromium',
    timezoneId: 'Africa/Casablanca',
    locale: 'fr-FR',
  },
  webServer: {
    command: `npx next start -p ${port}`,
    port,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});

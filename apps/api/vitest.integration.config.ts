import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { testEnv } from './tests/integration/testEnv.ts';

/*
 * Integration tests: the real API against a real PostgreSQL database, created
 * fresh for every run (migrated + seeded by tests/integration/globalSetup.ts).
 * Needs Docker running: `npm run db:up`. Run with `npm run test:integration`.
 */
export default defineConfig({
  resolve: {
    // Lets parity tests compare the API with the storefront's own mock-data functions.
    alias: { '@': fileURLToPath(new URL('../web/src', import.meta.url)) },
  },
  test: {
    include: ['tests/integration/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['tests/integration/globalSetup.ts'],
    // One database: files must not change it at the same time.
    fileParallelism: false,
    env: testEnv,
  },
});

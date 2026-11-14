import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Integration tests need a database: they have their own config (vitest.integration.config.ts).
    exclude: [...configDefaults.exclude, 'tests/integration/**'],
    environment: 'node',
    // Tests never read apps/api/.env: they get a known, quiet configuration.
    // The database URL is never dialled: tests mock the Prisma client.
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      WEB_ORIGIN: 'http://localhost:3000',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    },
  },
});

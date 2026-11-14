import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Tests never read apps/api/.env: they get a known, quiet configuration.
    env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', WEB_ORIGIN: 'http://localhost:3000' },
  },
});

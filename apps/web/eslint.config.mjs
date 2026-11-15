import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
    },
    rules: {
      // Architecture boundaries. Dependencies flow one way:
      // app → features / components → lib → config / styles.
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/components/ui',
              from: [
                './src/features',
                './src/components/commerce',
                './src/components/layout',
                './src/app',
                './src/data',
                './src/lib/data',
              ],
              message: 'ui/ primitives must stay free of business logic and app code.',
            },
            {
              target: './src/components/admin',
              from: [
                './src/features',
                './src/app',
                './src/data',
                './src/lib/data',
                './src/lib/admin-api',
              ],
              message:
                'admin/ components stay presentational: the dashboard features pass data and actions in.',
            },
            {
              target: ['./src/components/commerce', './src/components/sections'],
              from: ['./src/features', './src/app'],
              message:
                'commerce/ and sections/ stay presentational: pass state (cart, wishlist…) in via props.',
            },
            {
              target: ['./src/app', './src/components', './src/features'],
              from: './src/data',
              message: 'Read data through src/lib/data, never from mock files directly.',
            },
            {
              target: ['./src/components', './src/features', './src/lib'],
              from: './src/app',
              message: 'Nothing outside app/ may import from routes.',
            },
          ],
        },
      ],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);

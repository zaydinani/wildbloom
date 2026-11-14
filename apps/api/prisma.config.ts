// Prisma 7 no longer reads .env by itself: load apps/api/.env first.
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // The seed imports the storefront's mock data, which uses the web app's "@/" alias.
    seed: 'tsx --tsconfig prisma/tsconfig.json prisma/seed.ts',
  },
  datasource: {
    // Not env(): that throws when the variable is unset, which would also break
    // `prisma generate` (run on install) on machines without a database.
    url: process.env.DATABASE_URL ?? '',
  },
});

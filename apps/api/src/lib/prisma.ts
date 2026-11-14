import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

/**
 * The one database client for the whole process (it holds the connection pool).
 * Only services import it: routes and controllers never touch the database.
 */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: env.DATABASE_URL,
    // Prisma 7's pg default is to wait forever; fail fast so health checks answer.
    connectionTimeoutMillis: 5_000,
  }),
});

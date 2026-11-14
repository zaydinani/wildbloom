import { logger } from '../lib/logger';
import { prisma } from '../lib/prisma';

export type DatabaseStatus = 'connected' | 'unreachable';

/** Runs a trivial query to prove the database answers. Never throws. */
export async function checkDatabase(): Promise<DatabaseStatus> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'connected';
  } catch (error) {
    logger.warn({ err: error }, 'Database check failed');
    return 'unreachable';
  }
}

/** Closes the connection pool, for a clean shutdown. */
export function disconnectDatabase(): Promise<void> {
  return prisma.$disconnect();
}

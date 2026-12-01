import { Prisma } from '../generated/prisma/client';
import { prisma } from './prisma';

type Tx = Prisma.TransactionClient;

/**
 * True when PostgreSQL aborted a transaction because a concurrent one changed
 * what it read (SQLSTATE 40001). Prisma reports it as P2034, but with the pg
 * adapter it can also surface as the driver's own error (kind
 * "TransactionWriteConflict", originalCode "40001").
 */
export function isSerializationConflict(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') return true;
  if (!(error instanceof Error)) return false;
  const cause = (error as { cause?: { kind?: unknown; originalCode?: unknown } }).cause;
  return (
    error.message === 'TransactionWriteConflict' ||
    cause?.kind === 'TransactionWriteConflict' ||
    cause?.originalCode === '40001'
  );
}

/**
 * Runs `work` in a SERIALIZABLE transaction, retried when PostgreSQL aborts it
 * for a concurrent change. After a retry the rule checks inside `work` see the
 * other change and refuse cleanly (a 409, not a 500).
 */
export async function serializable<T>(work: (tx: Tx) => Promise<T>, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await prisma.$transaction(work, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (!isSerializationConflict(error) || attempt >= attempts) throw error;
    }
  }
}

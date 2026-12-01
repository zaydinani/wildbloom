import { describe, expect, it } from 'vitest';
import { Prisma } from '../src/generated/prisma/client';
import { isSerializationConflict } from '../src/lib/serializable';

describe('isSerializationConflict', () => {
  it('recognises Prisma P2034', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Write conflict', {
      code: 'P2034',
      clientVersion: 'test',
    });
    expect(isSerializationConflict(error)).toBe(true);
  });

  it('recognises the pg adapter’s own conflict error (SQLSTATE 40001)', () => {
    const error = Object.assign(new Error('TransactionWriteConflict'), {
      name: 'DriverAdapterError',
      cause: { kind: 'TransactionWriteConflict', originalCode: '40001' },
    });
    expect(isSerializationConflict(error)).toBe(true);
  });

  it('leaves every other error alone', () => {
    const unique = new Prisma.PrismaClientKnownRequestError('Unique', {
      code: 'P2002',
      clientVersion: 'test',
    });
    expect(isSerializationConflict(unique)).toBe(false);
    expect(isSerializationConflict(new Error('boom'))).toBe(false);
    expect(isSerializationConflict('nope')).toBe(false);
  });
});

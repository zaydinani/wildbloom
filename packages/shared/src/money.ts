import { z } from 'zod';

/**
 * A price: integer minor units (centimes) plus its ISO 4217 currency.
 * { amount: 45000, currency: 'MAD' } is 450.00 MAD. Avoids float rounding in totals.
 */
export type Money = { amount: number; currency: string };

/** Any currency. Apps that only accept the shop's currency narrow it further. */
export const moneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Use an ISO 4217 code such as MAD.'),
}) satisfies z.ZodType<Money>;

/*
 * Money arithmetic. Amounts stay integer minor units, so totals never pick up
 * float rounding. Mixing currencies throws: silently adding MAD to EUR would
 * show the customer a wrong total, which is worse than a crash in development.
 */

export function money(amount: number, currency: string): Money {
  return { amount, currency };
}

function assertSameCurrency(a: Money, b: Money) {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} and ${b.currency}.`);
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amount + b.amount, a.currency);
}

export function subtractMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amount - b.amount, a.currency);
}

export function multiplyMoney(value: Money, factor: number): Money {
  return money(value.amount * factor, value.currency);
}

/** `currency` is what an empty list adds up to. */
export function sumMoney(values: Money[], currency: string): Money {
  return values.reduce(addMoney, money(0, currency));
}

/** Negative when a < b, zero when equal, positive when a > b. Works as a sort comparator. */
export function compareMoney(a: Money, b: Money): number {
  assertSameCurrency(a, b);
  return a.amount - b.amount;
}

export function isSameMoney(a: Money, b: Money): boolean {
  return a.currency === b.currency && a.amount === b.amount;
}

/** Throws on an empty list: there is no sensible "lowest of nothing". */
export function minMoney(values: Money[]): Money {
  const [first, ...rest] = values;
  if (!first) throw new Error('minMoney needs at least one value.');
  return rest.reduce((lowest, value) => (compareMoney(value, lowest) < 0 ? value : lowest), first);
}

/** Throws on an empty list: there is no sensible "highest of nothing". */
export function maxMoney(values: Money[]): Money {
  const [first, ...rest] = values;
  if (!first) throw new Error('maxMoney needs at least one value.');
  return rest.reduce(
    (highest, value) => (compareMoney(value, highest) > 0 ? value : highest),
    first,
  );
}

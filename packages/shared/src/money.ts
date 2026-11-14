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

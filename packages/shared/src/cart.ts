import { z } from 'zod';
import { idSchema, variantSizeSchema, type VariantSize } from './catalog';
import { localizedSchema, type Localized } from './locale';
import { moneySchema, type Money } from './money';

/** Stable identity of a product + size + add-ons combination (a cart line's key). */
export function cartLineKey(productId: string, size: string, addOnIds: string[]): string {
  return [productId, size, [...addOnIds].sort().join('+')].join(':');
}

/** Most of one item a cart line can hold. */
export const MAX_LINE_QUANTITY = 20;

/**
 * One cart line. It is a snapshot of what the customer chose, so the cart
 * renders instantly without fetching products. Two lines are merged when
 * they share the same `key` (same product, size and add-ons).
 */
export interface CartLine {
  key: string;
  productId: string;
  slug: string;
  name: Localized;
  image: { src: string; alt: Localized };
  size: VariantSize;
  /** False for single-size products: the size label is hidden. */
  showSize: boolean;
  /** Price of the chosen size, without add-ons. */
  unitPrice: Money;
  addOns: { id: string; name: Localized; price: Money }[];
  quantity: number;
}

export const cartLineSchema = z.object({
  key: z.string(),
  productId: idSchema,
  slug: z.string(),
  name: localizedSchema,
  image: z.object({ src: z.string(), alt: localizedSchema }),
  size: variantSizeSchema,
  showSize: z.boolean(),
  unitPrice: moneySchema,
  addOns: z.array(z.object({ id: idSchema, name: localizedSchema, price: moneySchema })),
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
}) satisfies z.ZodType<CartLine>;

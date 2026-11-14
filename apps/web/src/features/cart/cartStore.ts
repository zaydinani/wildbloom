import { cartLineSchema } from '@wildbloom/shared';
import { z } from 'zod';
import { currencyCode } from '@/config/money';
import type { CartState } from '@/lib/cart';
import { createPersistentStore } from '@/lib/persistentStore';

const cartSchema = z.object({
  lines: z.array(
    cartLineSchema.refine(
      // A saved price in another currency means the shop's currency changed: start over.
      (line) =>
        [line.unitPrice, ...line.addOns.map((addOn) => addOn.price)].every(
          (price) => price.currency === currencyCode,
        ),
    ),
  ),
});

/** The cart, persisted in localStorage. Bump the key version if CartLine changes shape. */
export const cartStore = createPersistentStore<CartState>({
  key: 'wildbloom:cart:v2',
  initial: { lines: [] },
  parse: (value) => {
    const result = cartSchema.safeParse(value);
    return result.success ? result.data : null;
  },
});

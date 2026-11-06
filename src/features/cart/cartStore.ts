import { z } from 'zod';
import type { CartState } from '@/lib/cart';
import { MAX_LINE_QUANTITY } from '@/lib/cart';
import { localizedSchema, moneySchema, variantSizeSchema } from '@/lib/data/schemas';
import { createPersistentStore } from '@/lib/persistentStore';

const cartSchema = z.object({
  lines: z.array(
    z.object({
      key: z.string(),
      productId: z.string(),
      slug: z.string(),
      name: localizedSchema,
      image: z.object({ src: z.string(), alt: localizedSchema }),
      size: variantSizeSchema,
      showSize: z.boolean(),
      unitPrice: moneySchema,
      addOns: z.array(z.object({ id: z.string(), name: localizedSchema, price: moneySchema })),
      quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
    }),
  ),
  zoneId: z.string().optional(),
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

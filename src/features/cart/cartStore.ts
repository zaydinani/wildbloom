import { z } from 'zod';
import { locales } from '@/i18n/locales';
import type { CartState } from '@/lib/cart';
import { MAX_LINE_QUANTITY } from '@/lib/cart';
import { createPersistentStore } from '@/lib/persistentStore';

const localized = z.object(
  Object.fromEntries(locales.map((locale) => [locale, z.string()])) as Record<
    (typeof locales)[number],
    z.ZodString
  >,
);

const cartSchema = z.object({
  lines: z.array(
    z.object({
      key: z.string(),
      productId: z.string(),
      slug: z.string(),
      name: localized,
      image: z.object({ src: z.string(), alt: localized }),
      size: z.enum(['classic', 'deluxe', 'grand']),
      showSize: z.boolean(),
      unitPrice: z.number().int().nonnegative(),
      addOns: z.array(
        z.object({ id: z.string(), name: localized, price: z.number().int().nonnegative() }),
      ),
      quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
    }),
  ),
  zoneId: z.string().optional(),
});

/** The cart, persisted in localStorage. Bump the key version if CartLine changes shape. */
export const cartStore = createPersistentStore<CartState>({
  key: 'wildbloom:cart:v1',
  initial: { lines: [] },
  parse: (value) => {
    const result = cartSchema.safeParse(value);
    return result.success ? result.data : null;
  },
});

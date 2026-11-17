import { z } from 'zod';
import { idSchema, productSorts, slugSchema } from './catalog';
import { defaultLocale, localeSchema } from './locale';
import { isoDateSchema } from './schedule';

/*
 * Query strings of the public API. Values arrive as text, so numbers and flags
 * are coerced here; anything invalid is a 400 rather than a silent default.
 */

export const MAX_PAGE_SIZE = 100;

/** "roses,tulipes" → ["roses", "tulipes"]. */
const idList = z
  .string()
  .transform((value) => value.split(',').filter(Boolean))
  .pipe(z.array(idSchema).max(50));

/** "1"/"true" → true, "0"/"false" → false. */
export const flagSchema = z
  .enum(['1', '0', 'true', 'false'])
  .transform((value) => value === '1' || value === 'true');

/** An empty query value (from a form) means "not set". */
export const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

/** A price bound in minor units. */
const amount = z.coerce.number().int().min(0);

export const localeQuerySchema = z.object({
  locale: localeSchema.default(defaultLocale),
});

export const productListQuerySchema = z.object({
  locale: localeSchema.default(defaultLocale),
  category: idSchema.optional(),
  occasion: idSchema.optional(),
  /** Matches products with at least one of these flower types. */
  flowerTypes: idList.optional(),
  /** Matches products with at least one of these colours. */
  colors: idList.optional(),
  /** Inclusive, in minor units, against the product's lowest price. */
  minPrice: amount.optional(),
  maxPrice: amount.optional(),
  featured: flagSchema.optional(),
  inStock: flagSchema.optional(),
  /** Only these products (e.g. the wishlist or the cart). */
  ids: idList.optional(),
  sort: z.enum(productSorts).default('featured'),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(MAX_PAGE_SIZE),
  offset: z.coerce.number().int().min(0).default(0),
});

export type ProductListQuery = z.output<typeof productListQuerySchema>;

export const productSlugParamsSchema = z.object({ slug: slugSchema });

export const deliverySlotsQuerySchema = z.object({ date: isoDateSchema });

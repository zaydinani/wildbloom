import { idSchema, imageAssetSchema, moneySchema } from '@wildbloom/shared';
import { z } from 'zod';
import { currencyCode } from '@/config/money';
import type { AboutContent, HomeContent } from './types';

/*
 * Storefront-only shapes. The catalogue schemas (products, add-ons…) live in
 * @wildbloom/shared so the API validates exactly the same data.
 */

/** A price in the shop's currency. Anything else means the currency changed since it was saved. */
export const shopMoneySchema = moneySchema.extend({ currency: z.literal(currencyCode) });

export const homeContentSchema = z.object({
  hero: z.object({
    image: imageAssetSchema,
    startImage: imageAssetSchema,
    endImage: imageAssetSchema,
  }),
  featuredCategoryIds: z.array(idSchema),
  flowerOfTheMoment: z.object({ image: imageAssetSchema, flowerTypeId: idSchema }),
  story: z.object({ image: imageAssetSchema, videoUrl: z.url().optional() }),
  instagram: z.object({
    handle: z.string().regex(/^[A-Za-z0-9._]{1,30}$/, 'An Instagram handle, without @.'),
    images: z.array(imageAssetSchema).min(3).max(8),
  }),
}) satisfies z.ZodType<HomeContent>;

export const aboutContentSchema = z.object({
  storyImage: imageAssetSchema,
  studioImage: imageAssetSchema,
}) satisfies z.ZodType<AboutContent>;

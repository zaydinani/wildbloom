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
  hero: z.object({ image: imageAssetSchema, secondaryImage: imageAssetSchema.optional() }),
  featuredCategoryIds: z.array(idSchema),
}) satisfies z.ZodType<HomeContent>;

export const aboutContentSchema = z.object({
  storyImage: imageAssetSchema,
  studioImage: imageAssetSchema,
}) satisfies z.ZodType<AboutContent>;

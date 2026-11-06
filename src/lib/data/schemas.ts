import { z } from 'zod';
import { currencyCode } from '@/config/money';
import type { Money } from '@/config/types';
import { locales, type Localized } from '@/i18n/locales';
import type {
  AboutContent,
  AddOn,
  Category,
  Color,
  FlowerType,
  HomeContent,
  ImageAsset,
  Occasion,
  Product,
  ProductVariant,
} from './types';

/*
 * Runtime shapes of shop data. Each is tied to its TypeScript type, so the two
 * can't drift apart. Mock data is checked against them when it loads (see
 * catalogue.ts), and the saved cart reuses them when it's read back.
 */

export const localizedSchema = z.object(
  Object.fromEntries(locales.map((locale) => [locale, z.string().min(1)])) as Record<
    (typeof locales)[number],
    z.ZodString
  >,
) satisfies z.ZodType<Localized>;

/** A different currency means the shop's currency changed since this value was created. */
export const moneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.literal(currencyCode),
}) satisfies z.ZodType<Money>;

const idSchema = z.string().min(1);
const slugSchema = z.string().regex(/^[a-z0-9-]+$/, 'Use lowercase letters, digits and dashes.');

const imageSchema = z.object({
  src: z.string().min(1),
  alt: localizedSchema,
}) satisfies z.ZodType<ImageAsset>;

export const variantSizeSchema = z.enum(['classic', 'deluxe', 'grand']);

const variantSchema = z.object({
  id: variantSizeSchema,
  price: moneySchema,
  details: localizedSchema.optional(),
}) satisfies z.ZodType<ProductVariant>;

export const productSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: localizedSchema,
  shortDescription: localizedSchema,
  description: localizedSchema,
  images: z.array(imageSchema).min(1),
  price: moneySchema,
  variants: z.array(variantSchema).min(1),
  addOnIds: z.array(idSchema),
  categoryIds: z.array(idSchema),
  occasionIds: z.array(idSchema),
  flowerTypeIds: z.array(idSchema),
  colorIds: z.array(idSchema),
  tags: z.array(z.string()),
  inStock: z.boolean(),
  featured: z.boolean(),
  createdAt: z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Use an ISO date.'),
}) satisfies z.ZodType<Product>;

export const categorySchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: localizedSchema,
  description: localizedSchema,
  image: imageSchema,
}) satisfies z.ZodType<Category>;

export const occasionSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: localizedSchema,
  description: localizedSchema,
  image: imageSchema,
}) satisfies z.ZodType<Occasion>;

export const flowerTypeSchema = z.object({
  id: idSchema,
  name: localizedSchema,
}) satisfies z.ZodType<FlowerType>;

export const colorSchema = z.object({
  id: idSchema,
  name: localizedSchema,
  swatch: z.string().min(1),
}) satisfies z.ZodType<Color>;

export const addOnSchema = z.object({
  id: idSchema,
  name: localizedSchema,
  description: localizedSchema,
  price: moneySchema,
  image: imageSchema,
}) satisfies z.ZodType<AddOn>;

export const homeContentSchema = z.object({
  hero: z.object({ image: imageSchema, secondaryImage: imageSchema.optional() }),
  featuredCategoryIds: z.array(idSchema),
}) satisfies z.ZodType<HomeContent>;

export const aboutContentSchema = z.object({
  storyImage: imageSchema,
  studioImage: imageSchema,
}) satisfies z.ZodType<AboutContent>;

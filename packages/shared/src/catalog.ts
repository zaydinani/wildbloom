import { z } from 'zod';
import { localizedSchema, type Localized } from './locale';
import { moneySchema, type Money } from './money';

/*
 * Catalogue contracts. The storefront renders these shapes whatever their source
 * (mock files today, the API later), and the API returns them.
 */

export interface ImageAsset {
  src: string;
  alt: Localized;
}

/** Taxonomy ids are URL-safe and appear in URLs and filters (e.g. ?occasion=anniversaire). */
export interface Category {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  image: ImageAsset;
}

export interface Occasion {
  id: string;
  slug: string;
  name: Localized;
  /** Short line for cards and page intros. */
  description: Localized;
  image: ImageAsset;
}

export interface FlowerType {
  id: string;
  name: Localized;
}

export interface Color {
  id: string;
  name: Localized;
  /** Any CSS background value (a hex or a gradient for "mixed"). */
  swatch: string;
}

export interface AddOn {
  id: string;
  name: Localized;
  description: Localized;
  price: Money;
  image: ImageAsset;
}

export const variantSizes = ['classic', 'deluxe', 'grand'] as const;
export type VariantSize = (typeof variantSizes)[number];

export interface ProductVariant {
  id: VariantSize;
  price: Money;
  /** Optional detail shown under the size, e.g. "12 roses" or "Pot Ø 17 cm". */
  details?: Localized;
}

export interface Product {
  id: string;
  /** Slug in the language the product was asked for. */
  slug: string;
  /**
   * Slug in every language. The API always sends it (slugs can differ per
   * language once the dashboard edits them); mock data may leave it out.
   */
  slugs?: Localized;
  name: Localized;
  /** One sentence for cards and meta descriptions. */
  shortDescription: Localized;
  description: Localized;
  /** First image is the main one. */
  images: ImageAsset[];
  /** Lowest variant price, for listings and sorting. */
  price: Money;
  /** At least one. A single variant hides the size picker. */
  variants: ProductVariant[];
  addOnIds: string[];
  categoryIds: string[];
  occasionIds: string[];
  flowerTypeIds: string[];
  colorIds: string[];
  /** Free-form labels. "bestseller" and "new" show as badges. */
  tags: string[];
  inStock: boolean;
  featured: boolean;
  /** ISO date. */
  createdAt: string;
}

/**
 * Sort options. "featured" puts featured products first, then newest; "manual" is
 * the shop's own order (sortOrder), used by the home page selection.
 */
export const productSorts = ['featured', 'newest', 'price-asc', 'price-desc', 'manual'] as const;
export type ProductSort = (typeof productSorts)[number];

export interface ProductList {
  items: Product[];
  /** Total matches before limit/offset, for pagination. */
  total: number;
}

/** GET /api/products/:slug: a product with everything its page shows. */
export interface ProductDetail {
  product: Product;
  /** The add-ons offered with it, in display order. */
  addOns: AddOn[];
  categories: Category[];
  occasions: Occasion[];
  /** Its slug in every language, for the language switcher. */
  slugs: Localized;
}

/** A row id: a storefront id ("p-001", "bouquets") or a cuid. Capped so no huge value reaches a query. */
export const idSchema = z.string().min(1).max(100);
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, digits and dashes.');

export const imageAssetSchema = z.object({
  src: z.string().min(1),
  alt: localizedSchema,
}) satisfies z.ZodType<ImageAsset>;

export const variantSizeSchema = z.enum(variantSizes);

export const productVariantSchema = z.object({
  id: variantSizeSchema,
  price: moneySchema,
  details: localizedSchema.optional(),
}) satisfies z.ZodType<ProductVariant>;

export const productSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  slugs: z.object({ fr: slugSchema, en: slugSchema }).optional(),
  name: localizedSchema,
  shortDescription: localizedSchema,
  description: localizedSchema,
  images: z.array(imageAssetSchema).min(1),
  price: moneySchema,
  variants: z.array(productVariantSchema).min(1),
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
  image: imageAssetSchema,
}) satisfies z.ZodType<Category>;

export const occasionSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: localizedSchema,
  description: localizedSchema,
  image: imageAssetSchema,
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
  image: imageAssetSchema,
}) satisfies z.ZodType<AddOn>;

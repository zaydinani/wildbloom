import { z } from 'zod';
import { optionalParam } from './api';
import { idSchema, variantSizeSchema, type VariantSize } from './catalog';
import type { Localized } from './locale';
import type { Money } from './money';

/*
 * Products in the dashboard. Validation messages are translation keys
 * (admin.products.errors.<key>), so the form shows them in either language.
 * Prices are integers in minor units, like everywhere else.
 */

/** Default label of each size, used when the dashboard creates a variant. */
export const variantSizeLabels: Record<VariantSize, Localized> = {
  classic: { fr: 'Classique', en: 'Classic' },
  deluxe: { fr: 'Deluxe', en: 'Deluxe' },
  grand: { fr: 'Grand', en: 'Grand' },
};

/** Badges the storefront knows how to show. Other tags are kept but not offered. */
export const productBadgeTags = ['bestseller', 'new', 'seasonal'] as const;

/**
 * A URL slug from any text: "Jardin d'Été" → "jardin-d-ete". Accents are
 * removed, everything else that isn't a letter or digit becomes a dash.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

const text = (max: number) => z.string().trim().min(1, 'required').max(max, 'tooLong');
const optionalText = (max: number) => z.string().trim().max(max, 'tooLong');

export const productTranslationInputSchema = z.object({
  name: text(120),
  /** Empty: the API makes one from the name (unique in that language). */
  slug: z
    .string()
    .trim()
    .max(80, 'tooLong')
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'slug'),
  shortDescription: text(300),
  description: text(4000),
  /** Empty: the storefront builds the title and description itself. */
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
});

/** A price in minor units: 45000 is 450.00 MAD. */
export const priceInputSchema = z
  .number()
  .int('price')
  .min(1, 'pricePositive')
  .max(100_000_000, 'tooLarge');

const idList = z.array(idSchema).max(50);

export const productInputSchema = z.object({
  translations: z.object({ fr: productTranslationInputSchema, en: productTranslationInputSchema }),
  variants: z
    .array(
      z.object({
        size: variantSizeSchema,
        price: priceInputSchema,
        /** Optional line under the size, e.g. "12 roses". */
        details: z.object({ fr: optionalText(80), en: optionalText(80) }),
      }),
    )
    .min(1, 'variantRequired')
    .refine(
      (variants) => new Set(variants.map((variant) => variant.size)).size === variants.length,
      'variantDuplicate',
    ),
  /** In display order; the first is the main image. */
  images: z
    .array(
      z.object({
        url: z.url('url').max(500, 'tooLong'),
        alt: z.object({ fr: text(200), en: text(200) }),
      }),
    )
    .min(1, 'imageRequired')
    .max(12, 'tooMany'),
  addOnIds: idList,
  categoryIds: idList,
  occasionIds: idList,
  flowerTypeIds: idList,
  colorIds: idList,
  tags: z.array(z.string().trim().min(1).max(30)).max(10),
  inStock: z.boolean(),
  featured: z.boolean(),
  /** False: hidden from the shop (archived). */
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(100_000),
});
export type ProductInput = z.output<typeof productInputSchema>;

/** The list's quick switches. */
export const productQuickUpdateSchema = z
  .object({ inStock: z.boolean(), featured: z.boolean(), active: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'required');

export const adminProductSorts = ['sortOrder', 'price', 'updatedAt', 'createdAt'] as const;

export const adminProductListQuerySchema = z.object({
  /** Name in either language, or id. */
  q: optionalParam(z.string().trim().min(1).max(100)),
  category: optionalParam(idSchema),
  status: optionalParam(z.enum(['active', 'archived'])),
  stock: optionalParam(z.enum(['in', 'out'])),
  sort: optionalParam(z.enum(adminProductSorts)).transform((value) => value ?? 'sortOrder'),
  dir: optionalParam(z.enum(['asc', 'desc'])).transform((value) => value ?? 'asc'),
  page: optionalParam(z.coerce.number().int().min(1)).transform((value) => value ?? 1),
  pageSize: optionalParam(z.coerce.number().int().min(1).max(100)).transform(
    (value) => value ?? 20,
  ),
});
export type AdminProductListQuery = z.output<typeof adminProductListQuerySchema>;

/** A product as the edit form loads it: the input plus what the server knows. */
export interface AdminProduct extends ProductInput {
  id: string;
  currency: string;
  /** Ordered at least once: can be archived, never deleted. */
  hasOrders: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductListItem {
  id: string;
  name: Localized;
  /** French slug, for the "view in shop" link. */
  slug: string;
  imageUrl: string | null;
  minPrice: Money;
  maxPrice: Money;
  inStock: boolean;
  featured: boolean;
  active: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface AdminProductList {
  items: AdminProductListItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** Answer of POST /api/admin/uploads. */
export interface UploadedImage {
  url: string;
}

/** Image types the upload accepts. */
export const uploadImageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

import type { Money } from '@/config/types';
import type { Localized } from '@/i18n/locales';

/*
 * Data contracts. Pages and components depend on these types only, never on
 * where the data comes from. When you move to a database, keep these shapes
 * (or map your documents to them) and nothing else has to change.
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

export type VariantSize = 'classic' | 'deluxe' | 'grand';

export interface ProductVariant {
  id: VariantSize;
  price: Money;
  /** Optional detail shown under the size, e.g. "12 roses" or "Pot Ø 17 cm". */
  details?: Localized;
}

export interface Product {
  id: string;
  slug: string;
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

/** Editable home page content (images and highlighted collections). */
export interface HomeContent {
  hero: { image: ImageAsset; secondaryImage?: ImageAsset };
  /** Categories shown in the "Browse the shop" block, in order. */
  featuredCategoryIds: string[];
}

/** Editable About page imagery. */
export interface AboutContent {
  storyImage: ImageAsset;
  studioImage: ImageAsset;
}

export type ProductSort = 'featured' | 'newest' | 'price-asc' | 'price-desc';

export interface ProductQuery {
  category?: string;
  occasion?: string;
  flowerTypes?: string[];
  colors?: string[];
  /** Inclusive, in minor units. */
  minPrice?: Money;
  /** Inclusive, in minor units. */
  maxPrice?: Money;
  inStockOnly?: boolean;
  sort?: ProductSort;
  limit?: number;
  offset?: number;
}

export interface ProductList {
  items: Product[];
  /** Total matches before limit/offset, for pagination. */
  total: number;
}

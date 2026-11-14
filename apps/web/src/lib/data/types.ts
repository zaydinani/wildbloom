import type { ImageAsset, Money, ProductSort } from '@wildbloom/shared';

export type {
  AddOn,
  Category,
  Color,
  FlowerType,
  ImageAsset,
  Occasion,
  Product,
  ProductList,
  ProductSort,
  ProductVariant,
  VariantSize,
} from '@wildbloom/shared';

/*
 * Data contracts. Pages and components depend on these types only, never on
 * where the data comes from. When you move to a database, keep these shapes
 * (or map your documents to them) and nothing else has to change.
 */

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
  featured?: boolean;
  /** Only these products. */
  ids?: string[];
  sort?: ProductSort;
  limit?: number;
  offset?: number;
}

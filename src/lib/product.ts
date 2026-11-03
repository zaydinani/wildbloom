import type { Product, ProductVariant, VariantSize } from '@/lib/data/types';

export type ProductBadge = 'soldOut' | 'new' | 'bestseller' | 'seasonal';

/** Badges to show on a product, most important first. */
export function getProductBadges(product: Product): ProductBadge[] {
  const badges: ProductBadge[] = [];
  if (!product.inStock) badges.push('soldOut');
  if (product.tags.includes('new')) badges.push('new');
  if (product.tags.includes('bestseller')) badges.push('bestseller');
  if (product.tags.includes('seasonal')) badges.push('seasonal');
  return badges;
}

/** True when the product has more than one size to choose from. */
export function hasSizeChoice(product: Product): boolean {
  return product.variants.length > 1;
}

export function getVariant(product: Product, size: VariantSize): ProductVariant | undefined {
  return product.variants.find((variant) => variant.id === size);
}

/** The variant preselected on the product page: Deluxe when offered, else the first one. */
export function getDefaultVariant(product: Product): ProductVariant {
  return getVariant(product, 'deluxe') ?? product.variants[0]!;
}

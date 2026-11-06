import { minorUnits } from './money';
import type { Money } from './types';

export interface PriceRange {
  /** Appears in the URL: /boutique?price=300-500 */
  id: string;
  /** Inclusive, in minor units. */
  min?: Money;
  /** Inclusive, in minor units. */
  max?: Money;
}

/** Catalogue display settings. */
export const shopConfig = {
  /** Products per page on the shop. */
  pageSize: 12,
  /** Products in the "featured" row on the home page. */
  featuredCount: 8,
  /** Related products on a product page. */
  relatedCount: 4,
  /** Price filter buckets (centimes). Labels are built from these values. */
  priceRanges: [
    { id: '0-300', max: minorUnits(30000) },
    { id: '300-500', min: minorUnits(30000), max: minorUnits(50000) },
    { id: '500-800', min: minorUnits(50000), max: minorUnits(80000) },
    { id: '800-plus', min: minorUnits(80000) },
  ] satisfies PriceRange[] as PriceRange[],
};

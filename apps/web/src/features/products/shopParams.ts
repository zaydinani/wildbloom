import { z } from 'zod';
import { shopConfig } from '@/config/shop.config';
import type { ProductQuery, ProductSort } from '@/lib/data/types';

/*
 * Shop filters live in the URL so results are shareable, crawlable and work
 * with the back button. This file converts between URL params and filters.
 *
 *   /boutique?occasion=anniversaire&flower=roses,tulipes&price=300-500&sort=price-asc&page=2
 */

export const sortOptions = [
  'featured',
  'newest',
  'price-asc',
  'price-desc',
] as const satisfies ProductSort[];

export interface ShopFilters {
  category?: string;
  occasion?: string;
  flowers: string[];
  colors: string[];
  /** id of a range in shopConfig.priceRanges. */
  price?: string;
  inStock: boolean;
  sort: ProductSort;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

const single = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) => (Array.isArray(value) ? value[0] : value) || undefined);

const list = single.transform((value) => (value ? value.split(',').filter(Boolean) : []));

const schema = z.object({
  category: single,
  occasion: single,
  flower: list,
  color: list,
  price: single.transform((value) =>
    shopConfig.priceRanges.some((range) => range.id === value) ? value : undefined,
  ),
  stock: single.transform((value) => value === '1'),
  sort: single.transform((value): ProductSort =>
    (sortOptions as readonly string[]).includes(value ?? '') ? (value as ProductSort) : 'featured',
  ),
  page: single.transform((value) => Math.max(1, Number.parseInt(value ?? '1', 10) || 1)),
});

/** URL search params → filters. Unknown or invalid values fall back to defaults. */
export function parseShopParams(searchParams: RawSearchParams): ShopFilters {
  const parsed = schema.parse(searchParams);
  return {
    category: parsed.category,
    occasion: parsed.occasion,
    flowers: parsed.flower,
    colors: parsed.color,
    price: parsed.price,
    inStock: parsed.stock,
    sort: parsed.sort,
    page: parsed.page,
  };
}

/** Filters → URL query (defaults are left out to keep URLs short). */
export function toShopQuery(filters: Partial<ShopFilters>): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.category) query.category = filters.category;
  if (filters.occasion) query.occasion = filters.occasion;
  if (filters.flowers?.length) query.flower = filters.flowers.join(',');
  if (filters.colors?.length) query.color = filters.colors.join(',');
  if (filters.price) query.price = filters.price;
  if (filters.inStock) query.stock = '1';
  if (filters.sort && filters.sort !== 'featured') query.sort = filters.sort;
  if (filters.page && filters.page > 1) query.page = String(filters.page);
  return query;
}

/** Filters → shop link, without a dangling "?" when nothing is set. */
export function toShopHref(filters: Partial<ShopFilters>) {
  const query = toShopQuery(filters);
  return Object.keys(query).length > 0 ? { pathname: '/shop' as const, query } : ('/shop' as const);
}

/** Filters → data-layer query for the current page. */
export function toProductQuery(filters: ShopFilters): ProductQuery {
  const range = shopConfig.priceRanges.find((candidate) => candidate.id === filters.price);
  return {
    category: filters.category,
    occasion: filters.occasion,
    flowerTypes: filters.flowers,
    colors: filters.colors,
    minPrice: range?.min,
    maxPrice: range?.max,
    inStockOnly: filters.inStock,
    sort: filters.sort,
    limit: shopConfig.pageSize,
    offset: (filters.page - 1) * shopConfig.pageSize,
  };
}

/** Number of active filters (sort and page excluded), for the "Filtres (3)" button. */
export function countActiveFilters(filters: ShopFilters): number {
  return (
    Number(Boolean(filters.category)) +
    Number(Boolean(filters.occasion)) +
    filters.flowers.length +
    filters.colors.length +
    Number(Boolean(filters.price)) +
    Number(filters.inStock)
  );
}

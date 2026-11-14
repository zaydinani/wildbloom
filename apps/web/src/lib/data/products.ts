import { compareMoney, maxMoney, minMoney } from '@/lib/money';
import { products } from './catalogue';
import type { Money } from '@/config/types';
import type { Product, ProductList, ProductQuery, ProductSort } from './types';

/*
 * Product data access. Every function is async so the signatures stay the same
 * when the mock array is replaced by a database or an API.
 */

const sorters: Record<ProductSort, (a: Product, b: Product) => number> = {
  featured: (a, b) => Number(b.featured) - Number(a.featured) || newestFirst(a, b),
  newest: (a, b) => newestFirst(a, b),
  'price-asc': (a, b) => compareMoney(a.price, b.price),
  'price-desc': (a, b) => compareMoney(b.price, a.price),
};

function newestFirst(a: Product, b: Product) {
  return b.createdAt.localeCompare(a.createdAt);
}

/** True when `values` is empty or shares at least one entry with `productValues`. */
function matchesAny(productValues: string[], values?: string[]) {
  return !values?.length || values.some((value) => productValues.includes(value));
}

function matches(product: Product, query: ProductQuery): boolean {
  return (
    (!query.category || product.categoryIds.includes(query.category)) &&
    (!query.occasion || product.occasionIds.includes(query.occasion)) &&
    matchesAny(product.flowerTypeIds, query.flowerTypes) &&
    matchesAny(product.colorIds, query.colors) &&
    (query.minPrice === undefined || compareMoney(product.price, query.minPrice) >= 0) &&
    (query.maxPrice === undefined || compareMoney(product.price, query.maxPrice) <= 0) &&
    (!query.inStockOnly || product.inStock)
  );
}

/** Filtered, sorted, paginated product list. */
export async function getProducts(query: ProductQuery = {}): Promise<ProductList> {
  const { sort = 'featured', offset = 0, limit } = query;
  const filtered = products.filter((product) => matches(product, query)).sort(sorters[sort]);

  return {
    items: filtered.slice(offset, limit === undefined ? undefined : offset + limit),
    total: filtered.length,
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return products.find((product) => product.slug === slug) ?? null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  return products.filter((product) => ids.includes(product.id));
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  return products.filter((product) => product.featured).slice(0, limit);
}

/** Products sharing an occasion or category with `product`, best matches first. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const score = (candidate: Product) =>
    candidate.occasionIds.filter((id) => product.occasionIds.includes(id)).length +
    candidate.categoryIds.filter((id) => product.categoryIds.includes(id)).length * 2;

  return products
    .filter((candidate) => candidate.id !== product.id && score(candidate) > 0)
    .sort((a, b) => score(b) - score(a) || Number(b.inStock) - Number(a.inStock))
    .slice(0, limit);
}

/** For generateStaticParams and the sitemap. */
export async function getAllProductSlugs(): Promise<string[]> {
  return products.map((product) => product.slug);
}

/** Lowest and highest product price, for the price filter. */
export async function getPriceRange(): Promise<{ min: Money; max: Money }> {
  const prices = products.map((product) => product.price);
  return { min: minMoney(prices), max: maxMoney(prices) };
}

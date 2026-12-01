import { defaultLocale, type Locale } from '@wildbloom/shared';
import { dataSource } from '@/config/dataSource';
import type { Money } from '@/config/types';
import { compareMoney, maxMoney, minMoney } from '@/lib/money';
import { fetchAllProducts, fetchProductDetail, fetchProducts } from './api';
import { products } from './catalogue';
import type { Product, ProductList, ProductQuery, ProductSort } from './types';

/*
 * Product data access. Every function is async and has the same signature for
 * both data sources (DATA_SOURCE=mock|api), so pages never know which one runs.
 */

const sorters: Record<ProductSort, (a: Product, b: Product) => number> = {
  // The array is already in the shop's own order; a stable sort keeps it.
  manual: () => 0,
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
    (!query.ids || query.ids.includes(product.id)) &&
    (!query.category || product.categoryIds.includes(query.category)) &&
    (!query.occasion || product.occasionIds.includes(query.occasion)) &&
    matchesAny(product.flowerTypeIds, query.flowerTypes) &&
    matchesAny(product.colorIds, query.colors) &&
    (query.minPrice === undefined || compareMoney(product.price, query.minPrice) >= 0) &&
    (query.maxPrice === undefined || compareMoney(product.price, query.maxPrice) <= 0) &&
    (!query.inStockOnly || product.inStock) &&
    (!query.featured || product.featured)
  );
}

function mockProducts(query: ProductQuery): ProductList {
  const { sort = 'featured', offset = 0, limit } = query;
  const filtered = products.filter((product) => matches(product, query)).sort(sorters[sort]);
  return {
    items: filtered.slice(offset, limit === undefined ? undefined : offset + limit),
    total: filtered.length,
  };
}

/** Filtered, sorted, paginated product list. */
export async function getProducts(query: ProductQuery = {}): Promise<ProductList> {
  if (dataSource === 'mock') return mockProducts(query);
  return query.limit === undefined ? fetchAllProducts(query) : fetchProducts(query);
}

/** Every product, in the shop's own order. */
async function allProducts(): Promise<Product[]> {
  return (await getProducts({ sort: 'manual' })).items;
}

/** A product by its slug in `locale` (slugs can differ per language in the API). */
export async function getProductBySlug(
  slug: string,
  locale: Locale = defaultLocale,
): Promise<Product | null> {
  if (dataSource === 'mock') return products.find((product) => product.slug === slug) ?? null;
  return (await fetchProductDetail(slug, locale))?.product ?? null;
}

// The API accepts at most this many ids per request.
const IDS_PER_REQUEST = 50;

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  const chunks = Array.from({ length: Math.ceil(ids.length / IDS_PER_REQUEST) }, (_, index) =>
    ids.slice(index * IDS_PER_REQUEST, (index + 1) * IDS_PER_REQUEST),
  );
  const pages = await Promise.all(
    chunks.map((chunk) => getProducts({ ids: chunk, sort: 'manual' })),
  );
  return pages.flatMap((page) => page.items);
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  return (await getProducts({ featured: true, sort: 'manual', limit })).items;
}

/** Products sharing an occasion or category with `product`, best matches first. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const score = (candidate: Product) =>
    candidate.occasionIds.filter((id) => product.occasionIds.includes(id)).length +
    candidate.categoryIds.filter((id) => product.categoryIds.includes(id)).length * 2;

  return (await allProducts())
    .filter((candidate) => candidate.id !== product.id && score(candidate) > 0)
    .sort((a, b) => score(b) - score(a) || Number(b.inStock) - Number(a.inStock))
    .slice(0, limit);
}

/** Every product's slug in `locale`, for generateStaticParams. */
export async function getAllProductSlugs(locale: Locale = defaultLocale): Promise<string[]> {
  return (await allProducts()).map((product) => product.slugs?.[locale] ?? product.slug);
}

/** Lowest and highest product price, for the price filter. */
export async function getPriceRange(): Promise<{ min: Money; max: Money }> {
  const prices = (await allProducts()).map((product) => product.price);
  return { min: minMoney(prices), max: maxMoney(prices) };
}

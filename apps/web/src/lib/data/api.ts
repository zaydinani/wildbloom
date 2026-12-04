import { connection } from 'next/server';
import type { ProductDetail, ProductList, PublicSettings, RevalidateTag } from '@wildbloom/shared';
import { serverApiUrl } from '@/config/dataSource';
import type { AddOn, Category, Color, FlowerType, Occasion, ProductQuery } from './types';

/*
 * Reads from the Wildbloom API (DATA_SOURCE=api). Responses are cached by
 * Next.js and tagged, so POST /api/revalidate can refresh them the moment the
 * dashboard changes something. The timed revalidation is only a safety net.
 */

/** Cache tags: the ones POST /api/revalidate accepts. */
type CacheTag = RevalidateTag;

const SAFETY_REVALIDATE_SECONDS = 3600;
const TIMEOUT_MS = 8000;

/** The API could not be reached or answered with an error. Pages show their error state. */
export class ApiUnavailableError extends Error {
  constructor(path: string, cause?: unknown) {
    super(`The Wildbloom API is unavailable (${path}).`, { cause });
    this.name = 'ApiUnavailableError';
  }
}

/** GET a JSON resource; null on 404. */
async function get<T>(path: string, tag: CacheTag): Promise<T | null> {
  // No API address yet: on Vercel the binding (API_URL) only exists at run time,
  // not during `next build`. Render this page on its first visit instead of now.
  // (At run time inside a request this returns at once and the fetch below fails
  // as usual.)
  if (!serverApiUrl) await connection();
  let response: Response;
  try {
    response = await fetch(`${serverApiUrl}/api${path}`, {
      cache: 'force-cache',
      next: { tags: [tag], revalidate: SAFETY_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiUnavailableError(path, error);
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiUnavailableError(`${path} → ${response.status}`);
  return (await response.json()) as T;
}

async function getOrThrow<T>(path: string, tag: CacheTag): Promise<T> {
  const value = await get<T>(path, tag);
  if (value === null) throw new ApiUnavailableError(`${path} → 404`);
  return value;
}

const query = (params: Record<string, string | number | boolean | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

// The API's page size limit.
const PAGE_SIZE = 100;

/** One page of products, filtered and sorted by the API. */
export function fetchProducts(productQuery: ProductQuery): Promise<ProductList> {
  const { minPrice, maxPrice, flowerTypes, colors, inStockOnly, ...rest } = productQuery;
  return getOrThrow<ProductList>(
    `/products${query({
      category: rest.category,
      occasion: rest.occasion,
      flowerTypes: flowerTypes?.join(','),
      colors: colors?.join(','),
      minPrice: minPrice?.amount,
      maxPrice: maxPrice?.amount,
      inStock: inStockOnly ? 1 : undefined,
      featured: rest.featured ? 1 : undefined,
      ids: rest.ids?.join(','),
      sort: rest.sort,
      limit: rest.limit ?? PAGE_SIZE,
      offset: rest.offset,
    })}`,
    'products',
  );
}

/** Every matching product, page after page (the API caps one page at 100). */
export async function fetchAllProducts(productQuery: ProductQuery = {}): Promise<ProductList> {
  const first = await fetchProducts({ ...productQuery, limit: PAGE_SIZE, offset: 0 });
  const items = [...first.items];
  while (items.length < first.total) {
    const page = await fetchProducts({ ...productQuery, limit: PAGE_SIZE, offset: items.length });
    if (page.items.length === 0) break;
    items.push(...page.items);
  }
  return { items, total: first.total };
}

export const fetchProductDetail = (slug: string, locale: string) =>
  get<ProductDetail>(`/products/${encodeURIComponent(slug)}${query({ locale })}`, 'products');

const list = async <T>(path: string, tag: CacheTag) =>
  (await getOrThrow<{ items: T[] }>(path, tag)).items;

export const fetchCategories = () => list<Category>('/categories', 'categories');
export const fetchOccasions = () => list<Occasion>('/occasions', 'categories');
export const fetchFlowerTypes = () => list<FlowerType>('/flower-types', 'categories');
export const fetchColors = () => list<Color>('/colors', 'categories');
export const fetchAddOns = () => list<AddOn>('/add-ons', 'products');

export const fetchSettings = () => getOrThrow<PublicSettings>('/settings', 'settings');

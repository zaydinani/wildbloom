import {
  adminProductListQuerySchema,
  type AdminProductListQuery,
  type adminProductSorts,
} from '@wildbloom/shared';

/*
 * The products list lives in the URL (/admin/products?stock=out&page=2), like
 * the orders list, so a filtered view survives a reload and can be shared.
 */

const defaults = adminProductListQuerySchema.parse({});

/** URL search params → a valid query. Anything invalid falls back to its default. */
export function parseProductQuery(
  searchParams: Record<string, string | string[] | undefined>,
): AdminProductListQuery {
  const first = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  const result = adminProductListQuerySchema.safeParse(first);
  if (result.success) return result.data;
  // Drop only the invalid params, keep the rest.
  const invalid = new Set(result.error.issues.map((issue) => String(issue.path[0])));
  return adminProductListQuerySchema.parse(
    Object.fromEntries(Object.entries(first).filter(([key]) => !invalid.has(key))),
  );
}

/** A query as URL params, defaults left out to keep URLs short. */
export function toProductParams(query: AdminProductListQuery): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    if (value === defaults[key as keyof AdminProductListQuery]) continue;
    params[key] = String(value);
  }
  return params;
}

/** The products page with `changes` applied. Any filter change goes back to page 1. */
export function productsHref(
  query: AdminProductListQuery,
  changes: Partial<AdminProductListQuery>,
) {
  const next = { ...query, ...changes };
  if (!('page' in changes)) next.page = 1;
  return { pathname: '/admin/products' as const, query: toProductParams(next) };
}

/** Sorting by a column: the same column flips direction, a new one starts ascending. */
export function productSortHref(
  query: AdminProductListQuery,
  sort: (typeof adminProductSorts)[number],
) {
  const dir = query.sort === sort && query.dir === 'asc' ? 'desc' : 'asc';
  return productsHref(query, { sort, dir });
}

import {
  adminOrderListQuerySchema,
  type AdminOrderListQuery,
  type AdminOrderSort,
} from '@wildbloom/shared';

/*
 * The orders list lives in the URL (/admin/orders?status=PENDING&page=2), so a
 * filtered view can be reloaded, bookmarked or shared with a colleague.
 */

const defaults = adminOrderListQuerySchema.parse({});

/** URL search params → a valid query. Anything invalid falls back to its default. */
export function parseOrderQuery(
  searchParams: Record<string, string | string[] | undefined>,
): AdminOrderListQuery {
  const first = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  const result = adminOrderListQuerySchema.safeParse(first);
  if (result.success) return result.data;
  // Drop only the invalid params, keep the rest.
  const invalid = new Set(result.error.issues.map((issue) => String(issue.path[0])));
  return adminOrderListQuerySchema.parse(
    Object.fromEntries(Object.entries(first).filter(([key]) => !invalid.has(key))),
  );
}

/** A query as URL params, defaults left out to keep URLs short. */
export function toOrderParams(query: AdminOrderListQuery): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === false) continue;
    if (value === defaults[key as keyof AdminOrderListQuery]) continue;
    params[key] = value === true ? '1' : String(value);
  }
  return params;
}

/** The orders page with `changes` applied. Any filter change goes back to page 1. */
export function ordersHref(query: AdminOrderListQuery, changes: Partial<AdminOrderListQuery>) {
  const next = { ...query, ...changes };
  if (!('page' in changes)) next.page = 1;
  return { pathname: '/admin/orders' as const, query: toOrderParams(next) };
}

/** Sorting by a column: the same column flips direction, a new one starts newest/highest first. */
export function sortHref(query: AdminOrderListQuery, sort: AdminOrderSort) {
  const dir = query.sort === sort && query.dir === 'desc' ? 'asc' : 'desc';
  return ordersHref(query, { sort, dir });
}

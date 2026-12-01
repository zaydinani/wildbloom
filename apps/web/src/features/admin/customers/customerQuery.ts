import {
  adminCustomerListQuerySchema,
  type AdminCustomerListQuery,
  type adminCustomerSorts,
} from '@wildbloom/shared';

/* The customers list lives in the URL, like the orders and products lists. */

const defaults = adminCustomerListQuerySchema.parse({});

/** URL search params → a valid query. Anything invalid falls back to its default. */
export function parseCustomerQuery(
  searchParams: Record<string, string | string[] | undefined>,
): AdminCustomerListQuery {
  const first = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  const result = adminCustomerListQuerySchema.safeParse(first);
  if (result.success) return result.data;
  const invalid = new Set(result.error.issues.map((issue) => String(issue.path[0])));
  return adminCustomerListQuerySchema.parse(
    Object.fromEntries(Object.entries(first).filter(([key]) => !invalid.has(key))),
  );
}

/** A query as URL params, defaults left out. */
export function toCustomerParams(query: AdminCustomerListQuery): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    if (value === defaults[key as keyof AdminCustomerListQuery]) continue;
    params[key] = String(value);
  }
  return params;
}

/** The customers page with `changes` applied. A new search goes back to page 1. */
export function customersHref(
  query: AdminCustomerListQuery,
  changes: Partial<AdminCustomerListQuery>,
) {
  const next = { ...query, ...changes };
  if (!('page' in changes)) next.page = 1;
  return { pathname: '/admin/customers' as const, query: toCustomerParams(next) };
}

/** Same column: flip direction. Name starts A→Z, the others highest/newest first. */
export function customerSortHref(
  query: AdminCustomerListQuery,
  sort: (typeof adminCustomerSorts)[number],
) {
  const firstDir = sort === 'name' ? 'asc' : 'desc';
  const dir = query.sort === sort ? (query.dir === 'asc' ? 'desc' : 'asc') : firstDir;
  return customersHref(query, { sort, dir });
}

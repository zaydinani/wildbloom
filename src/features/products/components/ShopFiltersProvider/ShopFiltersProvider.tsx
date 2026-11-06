'use client';

import { createContext, useContext, useMemo, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';
import { toShopHref, type ShopFilters } from '../../shopParams';
import type { ShopFilterOptions } from '../ShopFilterPanel';

type ShopFiltersContextValue = {
  filters: ShopFilters;
  options: ShopFilterOptions;
  /** Matching products across all pages. */
  total: number;
  /** Rewrites the URL; the server then re-renders the matching products. */
  update: (next: Partial<ShopFilters>) => void;
  clearAll: () => void;
  isPending: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const ShopFiltersContext = createContext<ShopFiltersContextValue | null>(null);

export type ShopFiltersProviderProps = {
  filters: ShopFilters;
  options: ShopFilterOptions;
  total: number;
  children: ReactNode;
};

/** Filter state shared by the shop's toolbar, chips, results and drawer. */
export function ShopFiltersProvider({
  filters,
  options,
  total,
  children,
}: ShopFiltersProviderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const value = useMemo(() => {
    const update = (next: Partial<ShopFilters>) => {
      // Any filter or sort change goes back to page 1.
      const href = toShopHref({ ...filters, page: 1, ...next });
      startTransition(() => router.replace(href, { scroll: false }));
    };
    const clearAll = () =>
      update({
        category: undefined,
        occasion: undefined,
        flowers: [],
        colors: [],
        price: undefined,
        inStock: false,
      });
    return { filters, options, total, update, clearAll, isPending, drawerOpen, setDrawerOpen };
  }, [filters, options, total, router, isPending, drawerOpen]);

  return <ShopFiltersContext.Provider value={value}>{children}</ShopFiltersContext.Provider>;
}

export function useShopFilters(): ShopFiltersContextValue {
  const context = useContext(ShopFiltersContext);
  if (!context) throw new Error('useShopFilters must be used inside <ShopFiltersProvider>.');
  return context;
}

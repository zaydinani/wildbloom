'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';
import { useShopFilters } from '../ShopFiltersProvider';
import styles from '../ShopView/ShopView.module.scss';

/** Wraps the server-rendered results and dims them while new ones load. */
export function ShopResults({ children }: { children: ReactNode }) {
  const { isPending } = useShopFilters();
  return (
    <div className={clsx(styles.shopViewResults, isPending && styles.shopViewIsPending)}>
      {children}
    </div>
  );
}

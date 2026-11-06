import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { VisuallyHidden } from '@/components/ui';
import type { ShopFilters } from '../../shopParams';
import { ShopFilterChips } from '../ShopFilterChips';
import { ShopFilterDrawer } from '../ShopFilterDrawer';
import { ShopFilterPanel, type ShopFilterOptions } from '../ShopFilterPanel';
import { ShopFiltersProvider } from '../ShopFiltersProvider';
import { ShopResults } from '../ShopResults';
import { ShopToolbar } from '../ShopToolbar';
import styles from './ShopView.module.scss';

export type ShopViewProps = {
  filters: ShopFilters;
  options: ShopFilterOptions;
  /** Matching products across all pages. */
  total: number;
  /** The server-rendered product grid and pagination. */
  children: ReactNode;
};

/**
 * Shop layout: filter sidebar (drawer on mobile), sort, active filter chips.
 * Every change rewrites the URL; the server re-renders the matching products.
 */
export function ShopView({ filters, options, total, children }: ShopViewProps) {
  const t = useTranslations('shop');

  return (
    <ShopFiltersProvider filters={filters} options={options} total={total}>
      <div className={styles.shopView}>
        <aside className={styles.shopViewSidebar} aria-label={t('filters.title')}>
          <h2 className={styles.shopViewSidebarTitle}>{t('filters.title')}</h2>
          <ShopFilterPanel />
        </aside>

        <div className={styles.shopViewMain}>
          <ShopToolbar />
          <ShopFilterChips />
          <VisuallyHidden as="h2">{t('resultsHeading')}</VisuallyHidden>
          <ShopResults>{children}</ShopResults>
        </div>

        <ShopFilterDrawer />
      </div>
    </ShopFiltersProvider>
  );
}

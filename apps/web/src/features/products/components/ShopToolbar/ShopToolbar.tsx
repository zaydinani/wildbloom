'use client';

import { useTranslations } from 'next-intl';
import { Button, Select, Spinner } from '@/components/ui';
import { countActiveFilters, sortOptions, type ShopFilters } from '../../shopParams';
import { useShopFilters } from '../ShopFiltersProvider';
import styles from '../ShopView/ShopView.module.scss';

/** Result count, the mobile filter button and the sort menu. */
export function ShopToolbar() {
  const t = useTranslations('shop');
  const { filters, total, update, isPending, setDrawerOpen } = useShopFilters();
  const activeCount = countActiveFilters(filters);

  return (
    <div className={styles.shopViewToolbar}>
      <p className={styles.shopViewCount} aria-live="polite">
        {isPending && <Spinner size="sm" />}
        {t('resultCount', { count: total })}
      </p>
      <div className={styles.shopViewToolbarActions}>
        <Button
          variant="outline"
          size="sm"
          iconStart="filter"
          className={styles.shopViewFilterButton}
          onClick={() => setDrawerOpen(true)}
          aria-haspopup="dialog"
        >
          {activeCount > 0 ? t('filters.buttonCount', { count: activeCount }) : t('filters.title')}
        </Button>
        <Select
          size="sm"
          label={<span className={styles.shopViewSortLabel}>{t('sort.label')}</span>}
          className={styles.shopViewSort}
          value={filters.sort}
          onChange={(event) => update({ sort: event.target.value as ShopFilters['sort'] })}
          options={sortOptions.map((option) => ({ value: option, label: t(`sort.${option}`) }))}
        />
      </div>
    </div>
  );
}

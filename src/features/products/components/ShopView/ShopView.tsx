'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, Drawer, Icon, Select, Spinner } from '@/components/ui';
import { shopConfig } from '@/config/shop.config';
import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { countActiveFilters, sortOptions, toShopHref, type ShopFilters } from '../../shopParams';
import { usePriceRangeLabel } from '../../usePriceRangeLabel';
import { ShopFilterPanel, type ShopFilterOptions } from '../ShopFilterPanel';
import styles from './ShopView.module.scss';

export interface ShopViewProps {
  filters: ShopFilters;
  options: ShopFilterOptions;
  /** Matching products across all pages. */
  total: number;
  /** The server-rendered product grid and pagination. */
  children: ReactNode;
}

/**
 * Shop shell: filter sidebar (drawer on mobile), sort, active filter chips.
 * Every change rewrites the URL; the server re-renders the matching products.
 */
export function ShopView({ filters, options, total, children }: ShopViewProps) {
  const locale = useLocale();
  const t = useTranslations('shop');
  const router = useRouter();
  const priceLabel = usePriceRangeLabel();
  const [isPending, startTransition] = useTransition();
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  const activeCount = countActiveFilters(filters);
  const nameOf = <T extends { id: string; name: Record<string, string> }>(list: T[], id: string) =>
    list.find((item) => item.id === id)?.name[locale] ?? id;

  const chips: { key: string; label: string; remove: () => void }[] = [
    ...(filters.occasion
      ? [
          {
            key: 'occasion',
            label: nameOf(options.occasions, filters.occasion),
            remove: () => update({ occasion: undefined }),
          },
        ]
      : []),
    ...(filters.category
      ? [
          {
            key: 'category',
            label: nameOf(options.categories, filters.category),
            remove: () => update({ category: undefined }),
          },
        ]
      : []),
    ...filters.flowers.map((id) => ({
      key: `flower-${id}`,
      label: nameOf(options.flowerTypes, id),
      remove: () => update({ flowers: filters.flowers.filter((flower) => flower !== id) }),
    })),
    ...filters.colors.map((id) => ({
      key: `color-${id}`,
      label: nameOf(options.colors, id),
      remove: () => update({ colors: filters.colors.filter((color) => color !== id) }),
    })),
    ...(filters.price
      ? (() => {
          const range = shopConfig.priceRanges.find((candidate) => candidate.id === filters.price);
          return range
            ? [
                {
                  key: 'price',
                  label: priceLabel(range),
                  remove: () => update({ price: undefined }),
                },
              ]
            : [];
        })()
      : []),
    ...(filters.inStock
      ? [{ key: 'stock', label: t('filters.inStock'), remove: () => update({ inStock: false }) }]
      : []),
  ];

  return (
    <div className={styles.shopView}>
      <aside className={styles.shopViewSidebar} aria-label={t('filters.title')}>
        <h2 className={styles.shopViewSidebarTitle}>{t('filters.title')}</h2>
        <ShopFilterPanel filters={filters} options={options} onChange={update} />
      </aside>

      <div className={styles.shopViewMain}>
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
              {activeCount > 0
                ? t('filters.buttonCount', { count: activeCount })
                : t('filters.title')}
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

        {chips.length > 0 && (
          <ul className={styles.shopViewChips} aria-label={t('filters.active')}>
            {chips.map((chip) => (
              <li key={chip.key}>
                <button
                  type="button"
                  className={styles.shopViewChip}
                  onClick={chip.remove}
                  aria-label={t('filters.remove', { label: chip.label })}
                >
                  {chip.label}
                  <Icon name="close" size="sm" />
                </button>
              </li>
            ))}
            <li>
              <button type="button" className={styles.shopViewClear} onClick={clearAll}>
                {t('filters.clearAll')}
              </button>
            </li>
          </ul>
        )}

        <div className={cn(styles.shopViewResults, isPending && styles.shopViewIsPending)}>
          {children}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={t('filters.title')}
        side="start"
        closeLabel={t('filters.close')}
        footer={
          <div className={styles.shopViewDrawerFooter}>
            {activeCount > 0 && (
              <Button variant="ghost" onClick={clearAll}>
                {t('filters.clearAll')}
              </Button>
            )}
            <Button fullWidth loading={isPending} onClick={() => setDrawerOpen(false)}>
              {t('filters.showResults', { count: total })}
            </Button>
          </div>
        }
      >
        <ShopFilterPanel filters={filters} options={options} onChange={update} />
      </Drawer>
    </div>
  );
}

'use client';

import { useTranslations } from 'next-intl';
import { Button, Drawer } from '@/components/ui';
import { countActiveFilters } from '../../shopParams';
import { ShopFilterPanel } from '../ShopFilterPanel';
import { useShopFilters } from '../ShopFiltersProvider';
import styles from '../ShopView/ShopView.module.scss';

/** The filter panel in a drawer, for small screens. */
export function ShopFilterDrawer() {
  const t = useTranslations('shop');
  const { filters, total, clearAll, isPending, drawerOpen, setDrawerOpen } = useShopFilters();

  return (
    <Drawer
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      title={t('filters.title')}
      side="start"
      closeLabel={t('filters.close')}
      footer={
        <div className={styles.shopViewDrawerFooter}>
          {countActiveFilters(filters) > 0 && (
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
      <ShopFilterPanel />
    </Drawer>
  );
}

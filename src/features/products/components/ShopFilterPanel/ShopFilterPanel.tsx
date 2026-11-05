'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Accordion, Checkbox, RadioGroup } from '@/components/ui';
import { shopConfig } from '@/config/shop.config';
import type { Category, Color, FlowerType, Occasion } from '@/lib/data/types';
import { cn } from '@/lib/utils/cn';
import type { ShopFilters } from '../../shopParams';
import { usePriceRangeLabel } from '../../usePriceRangeLabel';
import styles from './ShopFilterPanel.module.scss';

export interface ShopFilterOptions {
  categories: Category[];
  occasions: Occasion[];
  flowerTypes: FlowerType[];
  colors: Color[];
}

export interface ShopFilterPanelProps {
  filters: ShopFilters;
  options: ShopFilterOptions;
  onChange: (next: Partial<ShopFilters>) => void;
  className?: string;
}

const ALL = '';

/** The filter groups (occasion, category, flower, colour, price, stock). */
export function ShopFilterPanel({ filters, options, onChange, className }: ShopFilterPanelProps) {
  const locale = useLocale();
  const t = useTranslations('shop.filters');
  const priceLabel = usePriceRangeLabel();

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  return (
    <div className={cn(styles.shopFilterPanel, className)}>
      <Accordion
        headingLevel={3}
        defaultOpen={['occasion', 'category', 'flower', 'color', 'price']}
        items={[
          {
            id: 'occasion',
            title: t('occasion'),
            content: (
              <RadioGroup
                legend={t('occasion')}
                hideLegend
                value={filters.occasion ?? ALL}
                onValueChange={(value) => onChange({ occasion: value || undefined })}
                options={[
                  { value: ALL, label: t('all') },
                  ...options.occasions.map((occasion) => ({
                    value: occasion.id,
                    label: occasion.name[locale],
                  })),
                ]}
              />
            ),
          },
          {
            id: 'category',
            title: t('category'),
            content: (
              <RadioGroup
                legend={t('category')}
                hideLegend
                value={filters.category ?? ALL}
                onValueChange={(value) => onChange({ category: value || undefined })}
                options={[
                  { value: ALL, label: t('all') },
                  ...options.categories.map((category) => ({
                    value: category.id,
                    label: category.name[locale],
                  })),
                ]}
              />
            ),
          },
          {
            id: 'flower',
            title: t('flower'),
            content: (
              <fieldset className={styles.shopFilterPanelFieldset}>
                <legend className={styles.shopFilterPanelSrOnly}>{t('flower')}</legend>
                <div className={styles.shopFilterPanelCheckList}>
                  {options.flowerTypes.map((flower) => (
                    <Checkbox
                      key={flower.id}
                      label={flower.name[locale]}
                      checked={filters.flowers.includes(flower.id)}
                      onChange={() => onChange({ flowers: toggle(filters.flowers, flower.id) })}
                    />
                  ))}
                </div>
              </fieldset>
            ),
          },
          {
            id: 'color',
            title: t('color'),
            content: (
              <fieldset className={styles.shopFilterPanelFieldset}>
                <legend className={styles.shopFilterPanelSrOnly}>{t('color')}</legend>
                <div className={styles.shopFilterPanelSwatches}>
                  {options.colors.map((color) => {
                    const checked = filters.colors.includes(color.id);
                    return (
                      <label
                        key={color.id}
                        className={cn(
                          styles.shopFilterPanelSwatch,
                          checked && styles.shopFilterPanelSwatchIsChecked,
                        )}
                      >
                        <input
                          type="checkbox"
                          className={styles.shopFilterPanelSwatchInput}
                          checked={checked}
                          onChange={() => onChange({ colors: toggle(filters.colors, color.id) })}
                        />
                        <span
                          className={styles.shopFilterPanelSwatchDot}
                          style={{ background: color.swatch }}
                          aria-hidden="true"
                        />
                        {color.name[locale]}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ),
          },
          {
            id: 'price',
            title: t('price'),
            content: (
              <RadioGroup
                legend={t('price')}
                hideLegend
                value={filters.price ?? ALL}
                onValueChange={(value) => onChange({ price: value || undefined })}
                options={[
                  { value: ALL, label: t('allPrices') },
                  ...shopConfig.priceRanges.map((range) => ({
                    value: range.id,
                    label: priceLabel(range),
                  })),
                ]}
              />
            ),
          },
        ]}
      />
      <div className={styles.shopFilterPanelStock}>
        <Checkbox
          label={t('inStock')}
          checked={filters.inStock}
          onChange={(event) => onChange({ inStock: event.target.checked })}
        />
      </div>
    </div>
  );
}

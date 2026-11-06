'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui';
import { shopConfig } from '@/config/shop.config';
import { usePriceRangeLabel } from '../../usePriceRangeLabel';
import { useShopFilters } from '../ShopFiltersProvider';
import styles from '../ShopView/ShopView.module.scss';

/** One removable chip per active filter, plus "clear all". */
export function ShopFilterChips() {
  const locale = useLocale();
  const t = useTranslations('shop');
  const priceLabel = usePriceRangeLabel();
  const { filters, options, update, clearAll } = useShopFilters();

  const nameOf = <T extends { id: string; name: Record<string, string> }>(list: T[], id: string) =>
    list.find((item) => item.id === id)?.name[locale] ?? id;
  const priceRange = shopConfig.priceRanges.find((range) => range.id === filters.price);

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
    ...(priceRange
      ? [
          {
            key: 'price',
            label: priceLabel(priceRange),
            remove: () => update({ price: undefined }),
          },
        ]
      : []),
    ...(filters.inStock
      ? [{ key: 'stock', label: t('filters.inStock'), remove: () => update({ inStock: false }) }]
      : []),
  ];

  if (chips.length === 0) return null;

  return (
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
  );
}

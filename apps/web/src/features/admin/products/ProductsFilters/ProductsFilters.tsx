'use client';

import type { AdminProductListQuery } from '@wildbloom/shared';
import { useTranslations } from 'next-intl';
import { SearchInput } from '@/components/admin';
import { Button, Select } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { productsHref } from '../productQuery';
import styles from './ProductsFilters.module.scss';

export type ProductsFiltersProps = {
  query: AdminProductListQuery;
  categories: { id: string; name: string }[];
};

/** Search, category, archived and stock filters. Every change updates the URL. */
export function ProductsFilters({ query, categories }: ProductsFiltersProps) {
  const t = useTranslations('admin.products.filters');
  const router = useRouter();

  const apply = (changes: Partial<AdminProductListQuery>) =>
    router.replace(productsHref(query, changes));
  const hasFilters = Boolean(query.q || query.category || query.status || query.stock);

  return (
    <div className={styles.productsFilters}>
      <SearchInput
        id="products-search"
        label={t('search')}
        placeholder={t('searchPlaceholder')}
        defaultValue={query.q ?? ''}
        clearLabel={t('clearSearch')}
        onSearch={(value) => apply({ q: value || undefined })}
        className={styles.productsFiltersSearch}
      />
      <Select
        id="products-category"
        label={t('category')}
        value={query.category ?? ''}
        onChange={(event) => apply({ category: event.target.value || undefined })}
        options={[
          { value: '', label: t('allCategories') },
          ...categories.map((category) => ({ value: category.id, label: category.name })),
        ]}
      />
      <Select
        id="products-status"
        label={t('status')}
        value={query.status ?? ''}
        onChange={(event) =>
          apply({ status: (event.target.value || undefined) as AdminProductListQuery['status'] })
        }
        options={[
          { value: '', label: t('allStatuses') },
          { value: 'active', label: t('active') },
          { value: 'archived', label: t('archived') },
        ]}
      />
      <Select
        id="products-stock"
        label={t('stock')}
        value={query.stock ?? ''}
        onChange={(event) =>
          apply({ stock: (event.target.value || undefined) as AdminProductListQuery['stock'] })
        }
        options={[
          { value: '', label: t('allStock') },
          { value: 'in', label: t('inStock') },
          { value: 'out', label: t('outOfStock') },
        ]}
      />
      {hasFilters && (
        <Button
          variant="ghost"
          onClick={() =>
            apply({ q: undefined, category: undefined, status: undefined, stock: undefined })
          }
        >
          {t('reset')}
        </Button>
      )}
    </div>
  );
}

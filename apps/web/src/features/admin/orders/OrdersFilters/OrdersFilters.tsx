'use client';

import { orderStatuses, type AdminOrderListQuery } from '@wildbloom/shared';
import { useTranslations } from 'next-intl';
import { SearchInput } from '@/components/admin';
import { Button, Input, Select } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { ordersHref } from '../orderQuery';
import styles from './OrdersFilters.module.scss';

export type OrdersFiltersProps = {
  query: AdminOrderListQuery;
};

/** Search, status, dates and the "today's deliveries" shortcut. Every change updates the URL. */
export function OrdersFilters({ query }: OrdersFiltersProps) {
  const t = useTranslations('admin.orders');
  const tStatus = useTranslations('admin.orderStatus');
  const router = useRouter();

  const apply = (changes: Partial<AdminOrderListQuery>) =>
    router.replace(ordersHref(query, changes));
  const hasFilters = Boolean(
    query.status || query.from || query.to || query.deliveryDate || query.today || query.q,
  );

  return (
    <div className={styles.ordersFilters}>
      <SearchInput
        id="orders-search"
        label={t('filters.search')}
        placeholder={t('filters.searchPlaceholder')}
        defaultValue={query.q ?? ''}
        clearLabel={t('filters.clearSearch')}
        onSearch={(value) => apply({ q: value || undefined })}
        className={styles.ordersFiltersSearch}
      />
      <Select
        id="orders-status"
        label={t('filters.status')}
        value={query.status ?? ''}
        onChange={(event) =>
          apply({ status: (event.target.value || undefined) as AdminOrderListQuery['status'] })
        }
        options={[
          { value: '', label: t('filters.allStatuses') },
          ...orderStatuses.map((status) => ({ value: status, label: tStatus(status) })),
        ]}
      />
      <Input
        id="orders-from"
        type="date"
        label={t('filters.from')}
        value={query.from ?? ''}
        onChange={(event) => apply({ from: event.target.value || undefined })}
      />
      <Input
        id="orders-to"
        type="date"
        label={t('filters.to')}
        value={query.to ?? ''}
        onChange={(event) => apply({ to: event.target.value || undefined })}
      />
      <Input
        id="orders-delivery-date"
        type="date"
        label={t('filters.deliveryDate')}
        value={query.deliveryDate ?? ''}
        onChange={(event) => apply({ deliveryDate: event.target.value || undefined })}
      />
      <div className={styles.ordersFiltersActions}>
        <Button
          variant={query.today ? 'primary' : 'outline'}
          iconStart="truck"
          aria-pressed={Boolean(query.today)}
          onClick={() => apply({ today: query.today ? undefined : true })}
        >
          {t('filters.today')}
        </Button>
        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() =>
              apply({
                status: undefined,
                from: undefined,
                to: undefined,
                deliveryDate: undefined,
                today: undefined,
                q: undefined,
              })
            }
          >
            {t('filters.reset')}
          </Button>
        )}
      </div>
    </div>
  );
}

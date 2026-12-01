'use client';

import type { AdminCustomerListQuery } from '@wildbloom/shared';
import { useTranslations } from 'next-intl';
import { SearchInput } from '@/components/admin';
import { useRouter } from '@/i18n/navigation';
import { customersHref } from '../customerQuery';
import styles from './CustomersSearch.module.scss';

/** Search by name, email or phone; Enter updates the URL. */
export function CustomersSearch({ query }: { query: AdminCustomerListQuery }) {
  const t = useTranslations('admin.customers');
  const router = useRouter();
  return (
    <SearchInput
      id="customers-search"
      className={styles.customersSearch}
      label={t('search')}
      placeholder={t('searchPlaceholder')}
      defaultValue={query.q ?? ''}
      clearLabel={t('clearSearch')}
      onSearch={(value) => router.replace(customersHref(query, { q: value || undefined }))}
    />
  );
}

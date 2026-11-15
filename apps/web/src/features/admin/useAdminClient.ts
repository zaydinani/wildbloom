'use client';

import { useMemo } from 'react';
import { createAdminClient } from '@/lib/admin-api';
import { useRouter } from '@/i18n/navigation';
import { useDataSource } from '@/lib/siteConfig/SiteConfigProvider';

/** The admin API client for client components: an expired session sends the user to login. */
export function useAdminClient() {
  const { apiUrl } = useDataSource();
  const router = useRouter();
  return useMemo(
    () =>
      createAdminClient({
        apiUrl,
        onUnauthenticated: () => router.replace('/admin/login'),
      }),
    [apiUrl, router],
  );
}

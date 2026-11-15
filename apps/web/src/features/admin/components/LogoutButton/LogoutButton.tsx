'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { IconButton } from '@/components/ui';
import { useRouter } from '@/i18n/navigation';
import { useAdminClient } from '../../useAdminClient';

/** Signs out (the API clears the session cookie) and returns to the login page. */
export function LogoutButton() {
  const t = useTranslations('admin.topbar');
  const client = useAdminClient();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const logout = async () => {
    setBusy(true);
    try {
      await client.post('/auth/logout');
    } catch {
      // Even if the API can't be reached, leave the dashboard: the cookie expires on its own.
    }
    router.replace('/admin/login');
    router.refresh();
  };

  return (
    <IconButton
      icon="signOut"
      label={t('logout')}
      variant="ghost"
      onClick={logout}
      disabled={busy}
      aria-busy={busy || undefined}
    />
  );
}

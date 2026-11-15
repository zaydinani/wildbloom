import { getTranslations } from 'next-intl/server';
import { AdminPageHeader } from '@/components/admin';
import { buttonStyles } from '@/components/ui';
import { Link } from '@/i18n/navigation';

/** Unknown dashboard page, inside the dashboard frame. */
export default async function AdminNotFound() {
  const t = await getTranslations('admin.notFound');
  return (
    <>
      <AdminPageHeader title={t('title')} description={t('text')} />
      <Link href="/admin" className={buttonStyles({ variant: 'outline' })}>
        {t('back')}
      </Link>
    </>
  );
}

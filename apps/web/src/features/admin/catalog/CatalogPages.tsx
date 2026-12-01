import { cache } from 'react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type {
  AdminAddOn,
  AdminItems,
  AdminTaxonomyItem,
  PublicSettings,
  TaxonomyKind,
} from '@wildbloom/shared';
import { getTranslations } from 'next-intl/server';
import { AdminPageHeader, DataTable, type DataTableColumn } from '@/components/admin';
import { Badge, buttonStyles, Icon } from '@/components/ui';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { AdminApiError } from '@/lib/admin-api';
import { adminServerGet } from '@/lib/admin-api/server';
import { requireAdmin } from '@/lib/admin-api/session';
import { formatMoney } from '@/lib/format/money';
import { SaveSwitch } from '../components/SaveSwitch';
import { AddOnForm } from './AddOnForm';
import { TaxonomyForm } from './TaxonomyForm';
import styles from './CatalogPages.module.scss';

/*
 * The pages of categories, occasions and add-ons. Route files stay thin and
 * render these (same layout for the three sections).
 */

const fetchItem = cache(async <T,>(path: string): Promise<T> => {
  try {
    return (await adminServerGet<{ item: T }>(path)).item;
  } catch (error) {
    if (error instanceof AdminApiError && (error.status === 404 || error.status === 400)) {
      notFound();
    }
    throw error;
  }
});

export const loadTaxonomyItem = (kind: TaxonomyKind, id: string) =>
  fetchItem<AdminTaxonomyItem>(`/admin/${kind}/${encodeURIComponent(id)}`);
export const loadAddOn = (id: string) =>
  fetchItem<AdminAddOn>(`/admin/add-ons/${encodeURIComponent(id)}`);

function Thumb({ url }: { url: string }) {
  return (
    <Image
      src={url}
      alt=""
      width={48}
      height={48}
      sizes="48px"
      className={styles.catalogPagesThumb}
    />
  );
}

async function BackLink({
  href,
  locale,
}: {
  href: `/admin/${TaxonomyKind | 'add-ons'}`;
  locale: Locale;
}) {
  const t = await getTranslations({ locale, namespace: 'admin.catalog' });
  return (
    <Link href={href} className={styles.catalogPagesBack}>
      <Icon name="arrowStart" size="sm" />
      {t('back')}
    </Link>
  );
}

export async function TaxonomyListPage({ kind, locale }: { kind: TaxonomyKind; locale: Locale }) {
  await requireAdmin(locale);
  const [{ items }, t, tSection] = await Promise.all([
    adminServerGet<AdminItems<AdminTaxonomyItem>>(`/admin/${kind}`),
    getTranslations({ locale, namespace: 'admin.catalog' }),
    getTranslations({ locale, namespace: `admin.catalog.${kind}` }),
  ]);
  const columns: DataTableColumn<AdminTaxonomyItem>[] = [
    {
      key: 'image',
      header: t('columns.image'),
      hideBelow: 'sm',
      cell: (item) => <Thumb url={item.imageUrl} />,
    },
    {
      key: 'name',
      header: t('columns.name'),
      cell: (item) => (
        <Link
          href={{ pathname: `/admin/${kind}/[id]`, params: { id: item.id } }}
          className={styles.catalogPagesName}
        >
          {item.translations[locale].name}
        </Link>
      ),
    },
    {
      key: 'slug',
      header: t('columns.slug'),
      hideBelow: 'md',
      cell: (item) => <code dir="ltr">{item.translations[locale].slug}</code>,
    },
    {
      key: 'products',
      header: t('columns.products'),
      align: 'end',
      cell: (item) => item.productCount,
    },
    {
      key: 'sortOrder',
      header: t('columns.sortOrder'),
      align: 'end',
      hideBelow: 'md',
      cell: (item) => item.sortOrder,
    },
  ];
  return (
    <>
      <AdminPageHeader
        title={tSection('title')}
        description={tSection('count', { count: items.length })}
        actions={
          <Link href={`/admin/${kind}/new`} className={buttonStyles()}>
            {tSection('new')}
          </Link>
        }
      />
      <DataTable
        caption={tSection('title')}
        columns={columns}
        rows={items}
        getRowKey={(item) => item.id}
        emptyState={tSection('empty')}
      />
    </>
  );
}

export async function TaxonomyEditPage({
  kind,
  locale,
  id,
}: {
  kind: TaxonomyKind;
  locale: Locale;
  /** Absent for a new one. */
  id?: string;
}) {
  await requireAdmin(locale);
  const [item, tSection] = await Promise.all([
    id ? loadTaxonomyItem(kind, id) : undefined,
    getTranslations({ locale, namespace: `admin.catalog.${kind}` }),
  ]);
  return (
    <>
      <BackLink href={`/admin/${kind}`} locale={locale} />
      <AdminPageHeader title={item ? item.translations[locale].name : tSection('newTitle')} />
      <TaxonomyForm key={item?.id ?? 'new'} kind={kind} item={item} />
    </>
  );
}

export async function AddOnListPage({ locale }: { locale: Locale }) {
  await requireAdmin(locale);
  const [{ items }, t, tSection] = await Promise.all([
    adminServerGet<AdminItems<AdminAddOn>>('/admin/add-ons'),
    getTranslations({ locale, namespace: 'admin.catalog' }),
    getTranslations({ locale, namespace: 'admin.catalog.addOns' }),
  ]);
  const columns: DataTableColumn<AdminAddOn>[] = [
    {
      key: 'image',
      header: t('columns.image'),
      hideBelow: 'sm',
      cell: (addOn) => <Thumb url={addOn.imageUrl} />,
    },
    {
      key: 'name',
      header: t('columns.name'),
      cell: (addOn) => (
        <>
          <Link
            href={{ pathname: '/admin/add-ons/[id]', params: { id: addOn.id } }}
            className={styles.catalogPagesName}
          >
            {addOn.translations[locale].name}
          </Link>
          {!addOn.active && (
            <Badge size="sm" className={styles.catalogPagesBadge}>
              {t('hidden')}
            </Badge>
          )}
        </>
      ),
    },
    {
      key: 'price',
      header: t('columns.price'),
      align: 'end',
      cell: (addOn) => formatMoney({ amount: addOn.price, currency: addOn.currency }, locale),
    },
    {
      key: 'active',
      header: t('columns.active'),
      cell: (addOn) => (
        <SaveSwitch
          path={`/admin/add-ons/${encodeURIComponent(addOn.id)}`}
          field="active"
          value={addOn.active}
          label={t('activeLabel', { name: addOn.translations[locale].name })}
          onText={t('shown')}
          offText={t('hidden')}
        />
      ),
    },
    {
      key: 'products',
      header: t('columns.products'),
      align: 'end',
      hideBelow: 'md',
      cell: (addOn) => addOn.productCount,
    },
  ];
  return (
    <>
      <AdminPageHeader
        title={tSection('title')}
        description={tSection('count', { count: items.length })}
        actions={
          <Link href="/admin/add-ons/new" className={buttonStyles()}>
            {tSection('new')}
          </Link>
        }
      />
      <DataTable
        caption={tSection('title')}
        columns={columns}
        rows={items}
        getRowKey={(addOn) => addOn.id}
        emptyState={tSection('empty')}
      />
    </>
  );
}

export async function AddOnEditPage({ locale, id }: { locale: Locale; id?: string }) {
  await requireAdmin(locale);
  const [addOn, settings, tSection] = await Promise.all([
    id ? loadAddOn(id) : undefined,
    adminServerGet<PublicSettings>('/settings'),
    getTranslations({ locale, namespace: 'admin.catalog.addOns' }),
  ]);
  return (
    <>
      <BackLink href="/admin/add-ons" locale={locale} />
      <AdminPageHeader title={addOn ? addOn.translations[locale].name : tSection('newTitle')} />
      <AddOnForm
        key={addOn?.id ?? 'new'}
        addOn={addOn}
        currency={addOn?.currency ?? settings.currency}
      />
    </>
  );
}

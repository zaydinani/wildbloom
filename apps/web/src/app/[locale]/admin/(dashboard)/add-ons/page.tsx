import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AddOnListPage } from '@/features/admin/catalog/CatalogPages';
import type { Locale } from '@/i18n/locales';

type PageProps = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.nav' });
  return { title: t('addOns') };
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  return <AddOnListPage locale={locale} />;
}

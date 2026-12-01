import type { Metadata } from 'next';
import { TaxonomyEditPage, loadTaxonomyItem } from '@/features/admin/catalog/CatalogPages';
import type { Locale } from '@/i18n/locales';
import { getAdminUser } from '@/lib/admin-api/server';

type PageProps = { params: Promise<{ locale: Locale; id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, id } = await params;
  // Signed out: the page itself redirects to login; no title needed.
  if (!(await getAdminUser())) return {};
  const item = await loadTaxonomyItem('categories', id);
  return { title: item.translations[locale].name };
}

export default async function Page({ params }: PageProps) {
  const { locale, id } = await params;
  return <TaxonomyEditPage kind="categories" locale={locale} id={id} />;
}

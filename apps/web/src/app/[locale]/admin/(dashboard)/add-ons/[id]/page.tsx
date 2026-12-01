import type { Metadata } from 'next';
import { AddOnEditPage, loadAddOn } from '@/features/admin/catalog/CatalogPages';
import type { Locale } from '@/i18n/locales';
import { getAdminUser } from '@/lib/admin-api/server';

type PageProps = { params: Promise<{ locale: Locale; id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, id } = await params;
  // Signed out: the page itself redirects to login; no title needed.
  if (!(await getAdminUser())) return {};
  const item = await loadAddOn(id);
  return { title: item.translations[locale].name };
}

export default async function Page({ params }: PageProps) {
  const { locale, id } = await params;
  return <AddOnEditPage locale={locale} id={id} />;
}

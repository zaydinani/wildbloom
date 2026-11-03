import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container, PageHeader } from '@/components/layout';
import { WishlistView } from '@/features/wishlist/components/WishlistView';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';

interface WishlistPageProps {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: WishlistPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'wishlist' });
  return { title: t('title'), robots: { index: false, follow: true } };
}

export default async function WishlistPage({ params }: WishlistPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('wishlist');
  const tCrumbs = await getTranslations('breadcrumbs');

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('title') },
        ]}
      />
      <Container size="xl">
        <WishlistView />
      </Container>
    </>
  );
}

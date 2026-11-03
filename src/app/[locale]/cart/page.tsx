import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container, PageHeader } from '@/components/layout';
import { CartView } from '@/features/cart/components/CartView';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';

interface CartPageProps {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: CartPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cart' });
  return { title: t('title'), robots: { index: false, follow: true } };
}

export default async function CartPage({ params }: CartPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('cart');
  const tCrumbs = await getTranslations('breadcrumbs');

  return (
    <>
      <PageHeader
        title={t('title')}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: t('title') },
        ]}
      />
      <Container size="xl">
        <CartView />
      </Container>
    </>
  );
}

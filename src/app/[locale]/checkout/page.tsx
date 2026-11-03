import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container, PageHeader } from '@/components/layout';
import { Checkout } from '@/features/checkout/components/Checkout';
import type { Locale } from '@/i18n/locales';
import { localizedPath } from '@/i18n/paths';

interface CheckoutPageProps {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'checkout' });
  return { title: t('title'), robots: { index: false, follow: true } };
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('checkout');
  const tCrumbs = await getTranslations('breadcrumbs');
  const tCart = await getTranslations('cart');

  return (
    <>
      <PageHeader
        title={t('title')}
        breadcrumbs={[
          { label: tCrumbs('home'), href: localizedPath('/', locale) },
          { label: tCart('title'), href: localizedPath('/cart', locale) },
          { label: t('title') },
        ]}
      />
      <Container size="xl">
        <Checkout />
      </Container>
    </>
  );
}

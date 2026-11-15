import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/locales';
import { getAddOns, getProductsByIds } from '@/lib/data';
import { Styleguide } from './_components/Styleguide';

type StyleguidePageProps = {
  params: Promise<{ locale: Locale }>;
};

/** Products shown in the commerce examples: one with sizes, one new, one sold out. */
const sampleProductIds = ['p-003', 'p-002', 'p-012', 'p-018'];

export async function generateMetadata({ params }: StyleguidePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'styleguide' });
  return {
    title: t('title'),
    robots: { index: false, follow: false },
  };
}

/** Hidden component gallery. Delete this folder to remove it from the template. */
export default async function StyleguidePage({ params }: StyleguidePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [products, addOns] = await Promise.all([getProductsByIds(sampleProductIds), getAddOns()]);
  return (
    <NextIntlClientProvider messages={await getMessages()}>
      <Styleguide products={products} addOns={addOns} />
    </NextIntlClientProvider>
  );
}

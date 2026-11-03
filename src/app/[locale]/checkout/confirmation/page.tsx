import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Section } from '@/components/layout';
import { OrderConfirmation } from '@/features/checkout/components/OrderConfirmation';
import type { Locale } from '@/i18n/locales';

interface ConfirmationPageProps {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: ConfirmationPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'confirmation' });
  return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

export default async function ConfirmationPage({ params }: ConfirmationPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Section containerSize="xl">
      <OrderConfirmation />
    </Section>
  );
}

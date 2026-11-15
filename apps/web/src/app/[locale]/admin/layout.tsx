import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NextIntlClientProvider, type Messages } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/locales';

type AdminRootLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: AdminRootLayoutProps): Promise<Metadata> {
  // The root layout already rejected unknown locales.
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: 'admin.meta' });
  return {
    title: { default: t('title'), template: t('titleTemplate') },
    // Private: never indexed, whatever robots.txt says.
    robots: { index: false, follow: false },
  };
}

/** Everything under /admin: private, with the dashboard's own translations. */
export default async function AdminRootLayout({ children, params }: AdminRootLayoutProps) {
  // The root layout already rejected unknown locales.
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const all = await getMessages();
  // A nested provider replaces the parent's messages: give it every namespace the
  // dashboard's client components use, and nothing of the shop's.
  const messages: Pick<Messages, 'admin' | 'common' | 'languageSwitcher'> = {
    admin: all.admin,
    common: all.common,
    languageSwitcher: all.languageSwitcher,
  };

  return <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>;
}

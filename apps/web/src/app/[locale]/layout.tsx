import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider, type Messages } from 'next-intl';
import { getTranslations, setRequestLocale, getMessages } from 'next-intl/server';
import { ToastProvider } from '@/components/ui';
import { getSiteConfig } from '@/lib/data';
import { apiSameOrigin, dataSource, publicApiUrl } from '@/config/dataSource';
import { localeDirection } from '@/i18n/locales';
import { routing } from '@/i18n/routing';
import { SiteConfigProvider } from '@/lib/siteConfig/SiteConfigProvider';
import { fontVariables } from '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/globals.css';

/**
 * Text only server components read (or only the dashboard needs). Leaving it out keeps it from being copied into every
 * page's HTML. A client component using one of these needs the namespace removed from here.
 */
const serverOnlyNamespaces = [
  'meta',
  'home',
  'about',
  'faq',
  'deliveryPage',
  'occasions',
  'notFound',
  'styleguide',
  // Sent only to the dashboard, by its own layout.
  'admin',
] as const;

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  const city = siteConfig.location.city[locale];

  return {
    metadataBase: new URL(siteConfig.url),
    applicationName: siteConfig.name,
    title: {
      default: t('defaultTitle', { city }),
      template: t('titleTemplate'),
    },
    description: t('defaultDescription', { city }),
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: '#fdfaf6',
};

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale });

  const allMessages = await getMessages();
  const clientMessages = Object.fromEntries(
    Object.entries(allMessages).filter(
      ([namespace]) => !(serverOnlyNamespaces as readonly string[]).includes(namespace),
    ),
  ) as Messages;

  return (
    <html lang={locale} dir={localeDirection[locale]} className={fontVariables}>
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          <SiteConfigProvider
            config={siteConfig}
            dataSource={dataSource}
            apiUrl={publicApiUrl}
            apiSameOrigin={apiSameOrigin}
          >
            <ToastProvider
              regionLabel={t('common.notifications')}
              dismissLabel={t('common.dismissNotification')}
            >
              {children}
            </ToastProvider>
          </SiteConfigProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

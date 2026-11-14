import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider, type Messages } from 'next-intl';
import { getTranslations, setRequestLocale, getMessages } from 'next-intl/server';
import { AnnouncementBar, WhatsAppButton } from '@/components/layout';
import { Footer } from '@/components/layout/Footer';
import { SkipLink, ToastProvider } from '@/components/ui';
import { getSiteConfig } from '@/lib/data';
import { CartDrawerContainer } from '@/features/cart/components/CartDrawerContainer';
import { CartProvider } from '@/features/cart/components/CartProvider';
import { SiteHeader } from '@/features/shell/SiteHeader';
import { WishlistProvider } from '@/features/wishlist/components/WishlistProvider';
import { dataSource, publicApiUrl } from '@/config/dataSource';
import { localeDirection } from '@/i18n/locales';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { getHomeContent, getPriceRange } from '@/lib/data';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { SiteConfigProvider } from '@/lib/siteConfig/SiteConfigProvider';
import { floristJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/seo/jsonLd';
import { fontVariables } from '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/globals.css';

/**
 * Text only server components read. Leaving it out keeps it from being copied into every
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
  const city = siteConfig.location.city[locale];
  const [home, priceRange] = await Promise.all([
    getHomeContent(),
    // Only for structured data: an unreachable API must not take the whole site down.
    getPriceRange().catch(() => undefined),
  ]);

  const allMessages = await getMessages();
  const clientMessages = Object.fromEntries(
    Object.entries(allMessages).filter(
      ([namespace]) => !(serverOnlyNamespaces as readonly string[]).includes(namespace),
    ),
  ) as Messages;

  return (
    <html lang={locale} dir={localeDirection[locale]} className={fontVariables}>
      <body>
        <JsonLd
          data={[
            floristJsonLd(locale, siteConfig, {
              image: home.hero.image.src,
              priceRange:
                priceRange &&
                `${formatMoney(priceRange.min, locale)} – ${formatMoney(priceRange.max, locale)}`,
            }),
            organizationJsonLd(locale, siteConfig),
            websiteJsonLd(locale, siteConfig),
          ]}
        />
        <NextIntlClientProvider messages={clientMessages}>
          <SiteConfigProvider config={siteConfig} dataSource={dataSource} apiUrl={publicApiUrl}>
            <ToastProvider
              regionLabel={t('common.notifications')}
              dismissLabel={t('common.dismissNotification')}
            >
              <CartProvider>
                <WishlistProvider>
                  <SkipLink>{t('common.skipToContent')}</SkipLink>
                  <AnnouncementBar label={t('announcement.label')}>
                    {t('announcement.sameDay', {
                      city,
                      cutoff: formatTimeOfDay(siteConfig.delivery.sameDayCutoff, locale),
                    })}
                  </AnnouncementBar>
                  <SiteHeader />
                  <main id="main">{children}</main>
                  <Footer />
                  <CartDrawerContainer />
                  <WhatsAppButton
                    phone={siteConfig.contact.whatsapp}
                    label={t('whatsapp.floatingLabel')}
                    message={t('whatsapp.defaultMessage', { name: siteConfig.name })}
                  />
                </WishlistProvider>
              </CartProvider>
            </ToastProvider>
          </SiteConfigProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

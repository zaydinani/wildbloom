import type { ReactNode } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { AnnouncementBar, WhatsAppButton } from '@/components/layout';
import { Footer } from '@/components/layout/Footer';
import { JsonLd } from '@/components/seo/JsonLd';
import { SkipLink } from '@/components/ui';
import { CartDrawerContainer } from '@/features/cart/components/CartDrawerContainer';
import { CartProvider } from '@/features/cart/components/CartProvider';
import { SiteHeader } from '@/features/shell/SiteHeader';
import { WishlistProvider } from '@/features/wishlist/components/WishlistProvider';
import type { Locale } from '@/i18n/locales';
import { getHomeContent, getPriceRange, getSiteConfig } from '@/lib/data';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { floristJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/seo/jsonLd';
import { absoluteUrl } from '@/lib/seo/urls';

type ShopLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

/**
 * The storefront's chrome: announcement bar, header, footer, cart and wishlist,
 * WhatsApp button and the shop's structured data. A route group, so URLs are
 * unchanged; the admin dashboard has its own layout beside it.
 */
export default async function ShopLayout({ children, params }: ShopLayoutProps) {
  // The root layout already rejected unknown locales.
  const locale = (await params).locale as Locale;
  const siteConfig = await getSiteConfig();
  const t = await getTranslations({ locale });
  const city = siteConfig.location.city[locale];
  const [home, priceRange] = await Promise.all([
    getHomeContent(),
    // Only for structured data: an unreachable API must not take the whole site down.
    // Optional (JSON-LD only), but Next's "render later" signal must pass through.
    getPriceRange().catch((error: unknown) => {
      unstable_rethrow(error);
      return undefined;
    }),
  ]);

  return (
    <>
      <JsonLd
        data={[
          floristJsonLd(locale, siteConfig, {
            image: absoluteUrl(home.hero.image.src),
            priceRange:
              priceRange &&
              `${formatMoney(priceRange.min, locale)} – ${formatMoney(priceRange.max, locale)}`,
          }),
          organizationJsonLd(locale, siteConfig),
          websiteJsonLd(locale, siteConfig),
        ]}
      />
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
    </>
  );
}

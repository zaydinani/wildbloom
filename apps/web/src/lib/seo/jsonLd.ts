import type { Money, SiteConfig } from '@/config/types';
import { maxMoney, minMoney } from '@/lib/money';
import type { Weekday } from '@/config/types';
import type { Locale } from '@/i18n/locales';
import type { Product } from '@/lib/data/types';
import { productHref } from '@/lib/product';
import { absoluteUrl, localizedUrl } from './urls';

/*
 * schema.org structured data builders. Everything location-related comes from
 * the shop's settings, so a shop in another city gets correct local SEO automatically.
 */

const schemaDay: Record<Weekday, string> = {
  Mo: 'Monday',
  Tu: 'Tuesday',
  We: 'Wednesday',
  Th: 'Thursday',
  Fr: 'Friday',
  Sa: 'Saturday',
  Su: 'Sunday',
};

const toMajor = ({ amount }: Money) => (amount / 100).toFixed(2);

/** The business behind the site, which search engines can show as a brand. */
export function organizationJsonLd(locale: Locale, siteConfig: SiteConfig) {
  const { contact, social } = siteConfig;
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': absoluteUrl('/#organization'),
    name: siteConfig.name,
    url: localizedUrl('/', locale),
    logo: absoluteUrl('/icon.svg'),
    email: contact.email,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: contact.phone.replace(/\s/g, ''),
      email: contact.email,
    },
    sameAs: Object.values(social).filter(Boolean),
  };
}

/** The shop as a Florist (a LocalBusiness subtype). */
export function floristJsonLd(
  locale: Locale,
  siteConfig: SiteConfig,
  options: { image: string; priceRange?: string },
) {
  const { location, contact, hours, social, delivery } = siteConfig;
  const city = location.city[locale];
  return {
    '@context': 'https://schema.org',
    '@type': 'Florist',
    '@id': absoluteUrl('/#florist'),
    parentOrganization: { '@id': absoluteUrl('/#organization') },
    name: siteConfig.name,
    url: localizedUrl('/', locale),
    image: options.image,
    logo: absoluteUrl('/icon.svg'),
    telephone: contact.phone.replace(/\s/g, ''),
    email: contact.email,
    priceRange: options.priceRange,
    currenciesAccepted: siteConfig.currency.code,
    paymentAccepted: 'Cash',
    address: {
      '@type': 'PostalAddress',
      streetAddress: location.streetAddress,
      addressLocality: city,
      addressRegion: location.region[locale],
      postalCode: location.postalCode,
      addressCountry: location.countryCode,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: location.geo.latitude,
      longitude: location.geo.longitude,
    },
    hasMap: `https://www.google.com/maps?q=${location.geo.latitude},${location.geo.longitude}`,
    openingHoursSpecification: hours.map((slot) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: slot.days.map((day) => schemaDay[day]),
      opens: slot.opens,
      closes: slot.closes,
    })),
    // One city: the shop delivers anywhere in it.
    areaServed: { '@type': 'City', name: delivery.city[locale] },
    sameAs: Object.values(social).filter(Boolean),
  };
}

export function websiteJsonLd(locale: Locale, siteConfig: SiteConfig) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absoluteUrl('/#website'),
    name: siteConfig.name,
    url: localizedUrl('/', locale),
    inLanguage: locale,
    publisher: { '@id': absoluteUrl('/#florist') },
  };
}

export function productJsonLd(product: Product, locale: Locale, siteConfig: SiteConfig) {
  const prices = product.variants.map((variant) => variant.price);
  const url = localizedUrl(productHref(product, locale), locale);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name[locale],
    description: product.description[locale],
    image: product.images.map((image) => image.src),
    sku: product.id,
    brand: { '@type': 'Brand', name: siteConfig.name },
    offers: {
      '@type': 'AggregateOffer',
      url,
      priceCurrency: siteConfig.currency.code,
      lowPrice: toMajor(minMoney(prices)),
      highPrice: toMajor(maxMoney(prices)),
      offerCount: product.variants.length,
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: { '@id': absoluteUrl('/#florist') },
      areaServed: { '@type': 'City', name: siteConfig.location.city[locale] },
    },
  };
}

/** BreadcrumbList from the same items the visible breadcrumb uses (relative hrefs are fine). */
export function breadcrumbJsonLd(items: { label: string; href?: string }[], currentUrl?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: item.href ? absoluteUrl(item.href) : currentUrl,
    })),
  };
}

export function faqJsonLd(questions: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

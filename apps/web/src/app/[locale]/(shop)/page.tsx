import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo/metadata';
import { CollectionCard } from '@/components/commerce';
import { Section } from '@/components/layout';
import { CardRail, CollectionGrid, CtaBanner, FeatureList, Hero } from '@/components/sections';
import { buttonStyles, Icon } from '@/components/ui';
import { shopConfig } from '@/config/shop.config';
import { getSiteConfig } from '@/lib/data';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import { DeliveryHighlights } from '@/features/delivery/components/DeliveryHighlights';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { getCategories, getFeaturedProducts, getHomeContent, getOccasions } from '@/lib/data';
import { formatTimeOfDay } from '@/lib/format/time';
import { whatsappUrl } from '@/lib/whatsapp';

type HomePageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const city = siteConfig.location.city[locale];
  return buildMetadata({
    locale,
    href: '/',
    title: t('defaultTitle', { city }),
    description: t('defaultDescription', { city }),
    absoluteTitle: true,
  });
}

export default async function HomePage({ params }: HomePageProps) {
  const siteConfig = await getSiteConfig();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');
  const tWhatsapp = await getTranslations('whatsapp');

  const [content, featured, occasions, categories] = await Promise.all([
    getHomeContent(),
    getFeaturedProducts(shopConfig.featuredCount),
    getOccasions(),
    getCategories(),
  ]);
  const highlightedCategories = content.featuredCategoryIds.flatMap(
    (id) => categories.find((category) => category.id === id) ?? [],
  );
  const city = siteConfig.location.city[locale];
  const cutoff = formatTimeOfDay(siteConfig.delivery.sameDayCutoff, locale);
  const { image, secondaryImage } = content.hero;

  return (
    <>
      <Hero
        eyebrow={t('hero.eyebrow', { city })}
        title={t.rich('hero.title', { em: (chunks) => <em>{chunks}</em> })}
        description={t('hero.description', { city })}
        image={{ src: image.src, alt: image.alt[locale] }}
        secondaryImage={
          secondaryImage && { src: secondaryImage.src, alt: secondaryImage.alt[locale] }
        }
        actions={
          <>
            <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
              {t('hero.shop')}
            </Link>
            <Link href="/occasions" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
              {t('hero.occasions')}
            </Link>
          </>
        }
        note={
          <>
            <span>
              <Icon name="truck" size="sm" /> {t('hero.noteSameDay', { cutoff })}
            </span>
            <span>
              <Icon name="checkCircle" size="sm" /> {t('hero.noteCod')}
            </span>
          </>
        }
      />

      <Section
        eyebrow={t('occasions.eyebrow')}
        title={t('occasions.title')}
        containerSize="xl"
        action={
          <Link href="/occasions" className={buttonStyles({ variant: 'link' })}>
            {t('occasions.action')}
          </Link>
        }
      >
        <CardRail label={t('occasions.title')}>
          {occasions.map((occasion) => (
            <CollectionCard
              key={occasion.id}
              href={{ pathname: '/occasions/[slug]', params: { slug: occasion.slug } }}
              title={occasion.name[locale]}
              description={occasion.description[locale]}
              image={{ src: occasion.image.src, alt: occasion.image.alt[locale] }}
            />
          ))}
        </CardRail>
      </Section>

      <Section
        eyebrow={t('featured.eyebrow')}
        title={t('featured.title')}
        containerSize="xl"
        spacing="sm"
        action={
          <Link href="/shop" className={buttonStyles({ variant: 'link' })}>
            {t('featured.action')}
          </Link>
        }
      >
        <ShopProductGrid products={featured} />
      </Section>

      <Section containerSize="xl" tone="muted">
        <FeatureList
          items={[
            {
              icon: 'truck',
              title: t('features.sameDay.title'),
              text: t('features.sameDay.text', { city, cutoff }),
            },
            {
              icon: 'flower',
              title: t('features.handmade.title'),
              text: t('features.handmade.text'),
            },
            { icon: 'gift', title: t('features.card.title'), text: t('features.card.text') },
            { icon: 'checkCircle', title: t('features.cod.title'), text: t('features.cod.text') },
          ]}
        />
      </Section>

      <Section eyebrow={t('categories.eyebrow')} title={t('categories.title')} containerSize="xl">
        <CollectionGrid columns={4}>
          {highlightedCategories.map((category) => (
            <CollectionCard
              key={category.id}
              href={{ pathname: '/shop', query: { category: category.id } }}
              title={category.name[locale]}
              description={category.description[locale]}
              image={{ src: category.image.src, alt: category.image.alt[locale] }}
            />
          ))}
        </CollectionGrid>
      </Section>

      <Section
        eyebrow={t('delivery.eyebrow')}
        title={t('delivery.title', { city })}
        description={t('delivery.description')}
        containerSize="xl"
        spacing="sm"
        action={
          <Link href="/delivery" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
            {t('delivery.action')}
          </Link>
        }
      >
        <DeliveryHighlights />
      </Section>

      <CtaBanner
        title={t('cta.title')}
        description={t('cta.description')}
        actions={
          <a
            href={whatsappUrl({
              phone: siteConfig.contact.whatsapp,
              message: tWhatsapp('defaultMessage', { name: siteConfig.name }),
            })}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles({ size: 'lg' })}
          >
            <Icon name="whatsapp" size="sm" />
            {t('cta.action')}
          </a>
        }
      />
    </>
  );
}

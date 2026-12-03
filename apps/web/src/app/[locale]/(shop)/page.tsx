import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo/metadata';
import { CategoryCard, CollectionCard } from '@/components/commerce';
import { Section } from '@/components/layout';
import {
  CtaBanner,
  FeatureSpotlight,
  InstagramGallery,
  Marquee,
  ShowcaseHero,
  StoryVideo,
  Testimonials,
  type Testimonial,
} from '@/components/sections';
import { buttonStyles, Icon, Reveal } from '@/components/ui';
import { getSiteConfig } from '@/lib/data';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import { DeliveryHighlights } from '@/features/delivery/components/DeliveryHighlights';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import { getCategories, getFeaturedProducts, getHomeContent, getOccasions } from '@/lib/data';
import { formatTimeOfDay } from '@/lib/format/time';
import { whatsappUrl } from '@/lib/whatsapp';
import styles from './page.module.scss';

type HomePageProps = {
  params: Promise<{ locale: Locale }>;
};

/** The selection shows one row: 4 products on wide screens, fewer on smaller ones (CSS). */
const FEATURED_IN_ROW = 4;

type RawTestimonial = Omit<Testimonial, 'ratingLabel' | 'slideLabel'>;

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
    getFeaturedProducts(FEATURED_IN_ROW),
    getOccasions(),
    getCategories(),
  ]);
  const highlightedCategories = content.featuredCategoryIds.flatMap(
    (id) => categories.find((category) => category.id === id) ?? [],
  );
  const city = siteConfig.location.city[locale];
  const cutoff = formatTimeOfDay(siteConfig.delivery.sameDayCutoff, locale);
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;

  const reviews = t.raw('testimonials.items') as RawTestimonial[];
  const testimonials: Testimonial[] = reviews.map((review, index) => ({
    ...review,
    ratingLabel: t('testimonials.rating', { rating: review.rating }),
    slideLabel: t('testimonials.slide', { position: index + 1, total: reviews.length }),
  }));

  return (
    <>
      <ShowcaseHero
        eyebrow={t('hero.eyebrow', { city })}
        title={t.rich('hero.title', { em })}
        description={t('hero.description', { city })}
        flowers={{
          center: { src: content.hero.image.src, alt: content.hero.image.alt[locale] },
          start: { src: content.hero.startImage.src, alt: content.hero.startImage.alt[locale] },
          end: { src: content.hero.endImage.src, alt: content.hero.endImage.alt[locale] },
        }}
        actions={
          <>
            <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
              {t('hero.shop')}
            </Link>
            <Link
              href="/occasions"
              className={buttonStyles({ variant: 'outlineInverse', size: 'lg' })}
            >
              {t('hero.occasions')}
            </Link>
          </>
        }
        highlights={[
          {
            icon: 'truck',
            title: t('highlights.sameDay.title'),
            text: t('highlights.sameDay.text', { cutoff }),
          },
          {
            icon: 'checkCircle',
            title: t('highlights.cod.title'),
            text: t('highlights.cod.text'),
          },
        ]}
      />

      <Reveal>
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
          <Marquee label={t('occasions.title')} interactive>
            {occasions.map((occasion) => (
              <CollectionCard
                key={occasion.id}
                href={{ pathname: '/occasions/[slug]', params: { slug: occasion.slug } }}
                title={occasion.name[locale]}
                description={occasion.description[locale]}
                image={{ src: occasion.image.src, alt: occasion.image.alt[locale] }}
              />
            ))}
          </Marquee>
        </Section>
      </Reveal>

      <Reveal>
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
          <ShopProductGrid products={featured} className={styles.homeOneRow} />
        </Section>
      </Reveal>

      <Reveal>
        <FeatureSpotlight
          eyebrow={t('spotlight.eyebrow')}
          title={t.rich('spotlight.title', { em })}
          subtitle={t('spotlight.subtitle')}
          text={t('spotlight.text')}
          image={{
            src: content.flowerOfTheMoment.image.src,
            alt: content.flowerOfTheMoment.image.alt[locale],
          }}
          action={
            <Link
              href={{
                pathname: '/shop',
                query: { flower: content.flowerOfTheMoment.flowerTypeId },
              }}
              className={buttonStyles()}
            >
              {t('spotlight.action')}
            </Link>
          }
        />
      </Reveal>

      <Section
        title={t.rich('categoriesShowcase.title', { em })}
        align="center"
        containerSize="xl"
        className={styles.homeCategories}
      >
        <ul className={styles.homeCategoriesGrid}>
          {highlightedCategories.map((category, index) => (
            <Reveal as="li" key={category.id} delay={index * 120}>
              <CategoryCard
                href={{ pathname: '/shop', query: { category: category.id } }}
                title={category.name[locale]}
                description={category.description[locale]}
                image={{ src: category.image.src, alt: category.image.alt[locale] }}
              />
            </Reveal>
          ))}
        </ul>
      </Section>

      <Reveal>
        <StoryVideo
          title={t.rich('story.title', { em })}
          image={{ src: content.story.image.src, alt: content.story.image.alt[locale] }}
          videoUrl={content.story.videoUrl}
          labels={{
            play: t('story.play'),
            close: t('story.close'),
            videoTitle: t('story.videoTitle'),
          }}
          features={[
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
      </Reveal>

      <Reveal>
        <Testimonials
          eyebrow={t('testimonials.eyebrow')}
          title={t.rich('testimonials.title', { em })}
          items={testimonials}
          labels={{ region: t('testimonials.region') }}
        />
      </Reveal>

      <Reveal>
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
      </Reveal>

      <Reveal>
        <InstagramGallery
          eyebrow={t('instagram.eyebrow')}
          title={t.rich('instagram.title', { em })}
          description={t('instagram.description')}
          handle={content.instagram.handle}
          profileUrl={
            siteConfig.social.instagram ?? `https://www.instagram.com/${content.instagram.handle}/`
          }
          images={content.instagram.images.map((photo) => ({
            src: photo.src,
            alt: photo.alt[locale],
          }))}
          labels={{
            follow: t('instagram.follow', { handle: content.instagram.handle }),
            photo: (alt) => t('instagram.photo', { alt }),
            newTab: t('instagram.newTab'),
          }}
        />
      </Reveal>

      <Reveal>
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
      </Reveal>
    </>
  );
}

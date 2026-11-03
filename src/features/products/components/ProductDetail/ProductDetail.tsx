import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { ProductGallery } from '@/components/commerce';
import { Accordion, Badge } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import type { AddOn, Occasion, Product } from '@/lib/data/types';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { getProductBadges } from '@/lib/product';
import { ProductPurchase } from '../ProductPurchase';
import styles from './ProductDetail.module.css';

export interface ProductDetailProps {
  product: Product;
  addOns: AddOn[];
  /** The product's occasions (resolved), shown as links. */
  occasions: Occasion[];
  /** Rendered above the gallery and info (typically <Breadcrumbs>). */
  breadcrumbs?: ReactNode;
}

/** Product page body: gallery, title, purchase panel, details accordion. */
export async function ProductDetail({
  product,
  addOns,
  occasions,
  breadcrumbs,
}: ProductDetailProps) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('product');
  const fees = siteConfig.delivery.zones.map((zone) => zone.fee);
  const badges = getProductBadges(product).filter((badge) => badge !== 'soldOut');

  return (
    <div className={styles.root}>
      {breadcrumbs && <div className={styles.breadcrumbs}>{breadcrumbs}</div>}
      <ProductGallery
        className={styles.gallery}
        images={product.images.map((image) => ({ src: image.src, alt: image.alt[locale] }))}
      />

      <div className={styles.info}>
        <header className={styles.header}>
          {badges.length > 0 && (
            <div className={styles.badges}>
              {badges.map((badge) => (
                <Badge key={badge} variant={badge === 'new' ? 'primary' : 'secondary'} size="sm">
                  {t(`badges.${badge}`)}
                </Badge>
              ))}
            </div>
          )}
          <h1 className={styles.title}>{product.name[locale]}</h1>
          <p className={styles.lead}>{product.shortDescription[locale]}</p>
        </header>

        <ProductPurchase product={product} addOns={addOns} />

        <Accordion
          className={styles.details}
          headingLevel={2}
          defaultOpen={['description']}
          items={[
            {
              id: 'description',
              title: t('details'),
              content: <p>{product.description[locale]}</p>,
            },
            {
              id: 'delivery',
              title: t('delivery'),
              content: (
                <p>
                  {t('deliveryText', {
                    city: siteConfig.location.city[locale],
                    cutoff: formatTimeOfDay(siteConfig.delivery.sameDayCutoff, locale),
                    minFee: formatMoney(Math.min(...fees), locale),
                    maxFee: formatMoney(Math.max(...fees), locale),
                  })}{' '}
                  <Link href="/delivery">{t('deliveryLink')}</Link>
                </p>
              ),
            },
            { id: 'care', title: t('care'), content: <p>{t('careText')}</p> },
          ]}
        />

        {occasions.length > 0 && (
          <div className={styles.occasions}>
            <h2 className={styles.occasionsTitle}>{t('occasions')}</h2>
            <ul className={styles.occasionList}>
              {occasions.map((occasion) => (
                <li key={occasion.id}>
                  <Link
                    href={{ pathname: '/occasions/[slug]', params: { slug: occasion.slug } }}
                    className={styles.occasionLink}
                  >
                    {occasion.name[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

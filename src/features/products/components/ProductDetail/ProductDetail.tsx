import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { ProductGallery } from '@/components/commerce';
import { Accordion, Badge } from '@/components/ui';
import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';
import { Link } from '@/i18n/navigation';
import type { AddOn, Occasion, Product } from '@/lib/data/types';
import { deliveryFeeRange } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { formatTimeOfDay } from '@/lib/format/time';
import { getProductBadges } from '@/lib/product';
import { ProductPurchase } from '../ProductPurchase';
import styles from './ProductDetail.module.scss';

export type ProductDetailProps = {
  product: Product;
  addOns: AddOn[];
  /** The product's occasions (resolved), shown as links. */
  occasions: Occasion[];
  /** Rendered above the gallery and info (typically <Breadcrumbs>). */
  breadcrumbs?: ReactNode;
};

/** Product page body: gallery, title, purchase panel, details accordion. */
export async function ProductDetail({
  product,
  addOns,
  occasions,
  breadcrumbs,
}: ProductDetailProps) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('product');
  const fees = deliveryFeeRange(siteConfig.delivery.zones);
  const badges = getProductBadges(product).filter((badge) => badge !== 'soldOut');

  return (
    <div className={styles.productDetail}>
      {breadcrumbs && <div className={styles.productDetailBreadcrumbs}>{breadcrumbs}</div>}
      <ProductGallery
        className={styles.productDetailGallery}
        images={product.images.map((image) => ({ src: image.src, alt: image.alt[locale] }))}
      />

      <div className={styles.productDetailInfo}>
        <header className={styles.productDetailHeader}>
          {badges.length > 0 && (
            <div className={styles.productDetailBadges}>
              {badges.map((badge) => (
                <Badge key={badge} variant={badge === 'new' ? 'primary' : 'secondary'} size="sm">
                  {t(`badges.${badge}`)}
                </Badge>
              ))}
            </div>
          )}
          <h1 className={styles.productDetailTitle}>{product.name[locale]}</h1>
          <p className={styles.productDetailLead}>{product.shortDescription[locale]}</p>
        </header>

        <ProductPurchase product={product} addOns={addOns} />

        <Accordion
          className={styles.productDetailDetails}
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
                    minFee: formatMoney(fees.min, locale),
                    maxFee: formatMoney(fees.max, locale),
                  })}{' '}
                  <Link href="/delivery">{t('deliveryLink')}</Link>
                </p>
              ),
            },
            { id: 'care', title: t('care'), content: <p>{t('careText')}</p> },
          ]}
        />

        {occasions.length > 0 && (
          <div>
            <h2 className={styles.productDetailOccasionsTitle}>{t('occasions')}</h2>
            <ul className={styles.productDetailOccasionList}>
              {occasions.map((occasion) => (
                <li key={occasion.id}>
                  <Link
                    href={{ pathname: '/occasions/[slug]', params: { slug: occasion.slug } }}
                    className={styles.productDetailOccasionLink}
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

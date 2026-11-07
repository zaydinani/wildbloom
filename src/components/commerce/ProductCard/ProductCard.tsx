import Image from 'next/image';
import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge, type BadgeVariant } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import type { Product } from '@/lib/data/types';
import { getProductBadges, hasSizeChoice, type ProductBadge } from '@/lib/product';
import clsx from 'clsx';
import { PriceTag } from '../PriceTag';
import styles from './ProductCard.module.scss';

const badgeVariant: Record<ProductBadge, BadgeVariant> = {
  soldOut: 'neutral',
  new: 'primary',
  bestseller: 'secondary',
  seasonal: 'warning',
};

export type ProductCardProps = {
  product: Product;
  /** Slot in the image's top corner, e.g. a wishlist button. */
  action?: ReactNode;
  /** Content under the price (e.g. an add-to-cart button). Stays clickable above the card link. */
  footer?: ReactNode;
  /** Load the image eagerly (first row of a page). */
  priority?: boolean;
  headingLevel?: 2 | 3;
  className?: string;
};

/** Product tile: image (second photo on hover), badges, name, starting price. Whole card is clickable. */
export function ProductCard({
  product,
  action,
  footer,
  priority = false,
  headingLevel = 3,
  className,
}: ProductCardProps) {
  const locale = useLocale();
  const t = useTranslations('product');
  const Heading = `h${headingLevel}` as const;
  const [image, hoverImage] = product.images;
  const badges = getProductBadges(product).slice(0, 2);

  return (
    <article
      className={clsx(
        styles.productCard,
        !product.inStock && styles.productCardIsSoldOut,
        className,
      )}
    >
      <div className={styles.productCardMedia}>
        {image && (
          <Image
            src={image.src}
            alt={image.alt[locale]}
            fill
            priority={priority}
            fetchPriority={priority ? 'high' : undefined}
            sizes="(min-width: 1200px) 300px, (min-width: 768px) 33vw, 50vw"
            className={styles.productCardImage}
          />
        )}
        {hoverImage && (
          <Image
            src={hoverImage.src}
            alt=""
            fill
            sizes="(min-width: 1200px) 300px, (min-width: 768px) 33vw, 50vw"
            className={styles.productCardHoverImage}
          />
        )}
        {badges.length > 0 && (
          <div className={styles.productCardBadges}>
            {badges.map((badge) => (
              <Badge key={badge} variant={badgeVariant[badge]} size="sm" tone="solid">
                {t(`badges.${badge}`)}
              </Badge>
            ))}
          </div>
        )}
        {action && <div className={styles.productCardAction}>{action}</div>}
      </div>
      <div className={styles.productCardBody}>
        <Heading className={styles.productCardName}>
          <Link
            href={{ pathname: '/shop/[slug]', params: { slug: product.slug } }}
            className={styles.productCardLink}
          >
            {product.name[locale]}
          </Link>
        </Heading>
        <PriceTag price={product.price} from={hasSizeChoice(product)} size="sm" />
        {footer && <div className={styles.productCardFooter}>{footer}</div>}
      </div>
    </article>
  );
}

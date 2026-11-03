import Image from 'next/image';
import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge, type BadgeVariant } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import type { Product } from '@/lib/data/types';
import { getProductBadges, hasSizeChoice, type ProductBadge } from '@/lib/product';
import { cn } from '@/lib/utils/cn';
import { PriceTag } from '../PriceTag';
import styles from './ProductCard.module.css';

const badgeVariant: Record<ProductBadge, BadgeVariant> = {
  soldOut: 'neutral',
  new: 'primary',
  bestseller: 'secondary',
  seasonal: 'warning',
};

export interface ProductCardProps {
  product: Product;
  /** Slot in the image's top corner, e.g. a wishlist button. */
  action?: ReactNode;
  /** Content under the price (e.g. an add-to-cart button). Stays clickable above the card link. */
  footer?: ReactNode;
  /** Load the image eagerly (first row of a page). */
  priority?: boolean;
  headingLevel?: 2 | 3;
  className?: string;
}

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
    <article className={cn(styles.root, !product.inStock && styles.soldOut, className)}>
      <div className={styles.media}>
        {image && (
          <Image
            src={image.src}
            alt={image.alt[locale]}
            fill
            priority={priority}
            sizes="(min-width: 1200px) 300px, (min-width: 768px) 33vw, 50vw"
            className={styles.image}
          />
        )}
        {hoverImage && (
          <Image
            src={hoverImage.src}
            alt=""
            fill
            sizes="(min-width: 1200px) 300px, (min-width: 768px) 33vw, 50vw"
            className={styles.hoverImage}
          />
        )}
        {badges.length > 0 && (
          <div className={styles.badges}>
            {badges.map((badge) => (
              <Badge key={badge} variant={badgeVariant[badge]} size="sm" tone="solid">
                {t(`badges.${badge}`)}
              </Badge>
            ))}
          </div>
        )}
        {action && <div className={styles.action}>{action}</div>}
      </div>
      <div className={styles.body}>
        <Heading className={styles.name}>
          <Link
            href={{ pathname: '/shop/[slug]', params: { slug: product.slug } }}
            className={styles.link}
          >
            {product.name[locale]}
          </Link>
        </Heading>
        <PriceTag amount={product.price} from={hasSizeChoice(product)} size="sm" />
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </article>
  );
}

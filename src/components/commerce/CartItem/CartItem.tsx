'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { IconButton } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { lineTotal, MAX_LINE_QUANTITY, type CartLine } from '@/lib/cart';
import { formatMoney } from '@/lib/format/money';
import { cn } from '@/lib/utils/cn';
import { QuantitySelector } from '../QuantitySelector';
import styles from './CartItem.module.scss';

const variantClass = {
  compact: undefined,
  full: styles.cartItemVariantFull,
};

export interface CartItemProps {
  line: CartLine;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
  /** `compact` for the drawer, `full` for the cart page. */
  variant?: 'compact' | 'full';
  /** Called when the product link is followed (e.g. to close the drawer). */
  onNavigate?: () => void;
  className?: string;
}

/** One cart line: photo, name, size and add-ons, quantity, line total, remove. */
export function CartItem({
  line,
  onQuantityChange,
  onRemove,
  variant = 'compact',
  onNavigate,
  className,
}: CartItemProps) {
  const locale = useLocale();
  const t = useTranslations('cart');
  const tProduct = useTranslations('product');
  const name = line.name[locale];

  return (
    <article className={cn(styles.cartItem, variantClass[variant], className)}>
      <div className={styles.cartItemThumb}>
        {line.image.src && (
          <Image
            src={line.image.src}
            alt={line.image.alt[locale]}
            fill
            sizes={variant === 'full' ? '120px' : '80px'}
          />
        )}
      </div>

      <div className={styles.cartItemInfo}>
        <h3 className={styles.cartItemName}>
          <Link
            href={{ pathname: '/shop/[slug]', params: { slug: line.slug } }}
            className={styles.cartItemLink}
            onClick={onNavigate}
          >
            {name}
          </Link>
        </h3>
        <ul className={styles.cartItemDetails}>
          {line.showSize && (
            <li>
              {t('sizeLine', {
                size: tProduct(`sizes.${line.size}`),
                price: formatMoney(line.unitPrice, locale),
              })}
            </li>
          )}
          {line.addOns.map((addOn) => (
            <li key={addOn.id}>
              + {addOn.name[locale]} · {formatMoney(addOn.price, locale)}
            </li>
          ))}
        </ul>
        <div className={styles.cartItemControls}>
          <QuantitySelector
            size="sm"
            value={line.quantity}
            max={MAX_LINE_QUANTITY}
            onChange={onQuantityChange}
          />
          <IconButton
            icon="trash"
            size="sm"
            label={t('remove', { name })}
            onClick={onRemove}
            className={styles.cartItemRemove}
          />
        </div>
      </div>

      <p className={styles.cartItemTotal}>{formatMoney(lineTotal(line), locale)}</p>
    </article>
  );
}

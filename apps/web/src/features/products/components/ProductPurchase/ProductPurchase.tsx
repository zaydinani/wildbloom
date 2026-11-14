'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AddOnPicker, PriceTag, QuantitySelector, VariantPicker } from '@/components/commerce';
import { Button, Icon } from '@/components/ui';
import type { AddOn, Product, VariantSize } from '@/lib/data/types';
import { formatMoney } from '@/lib/format/money';
import { addMoney, multiplyMoney } from '@/lib/money';
import { getDefaultVariant, getVariant, hasSizeChoice } from '@/lib/product';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { whatsappUrl } from '@/lib/whatsapp';
import { useAddToCart } from '@/features/cart/useAddToCart';
import { WishlistToggle } from '@/features/wishlist/components/WishlistToggle';
import styles from './ProductPurchase.module.scss';

export type ProductPurchaseProps = {
  product: Product;
  /** Add-ons available for this product (already resolved from product.addOnIds). */
  addOns: AddOn[];
};

/** Size, add-ons and quantity pickers with a live total, add-to-cart and order-by-WhatsApp. */
export function ProductPurchase({ product, addOns }: ProductPurchaseProps) {
  const { contact } = useSiteConfig();
  const locale = useLocale();
  const t = useTranslations('product');
  const [size, setSize] = useState<VariantSize>(getDefaultVariant(product).id);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const addToCart = useAddToCart();

  const variant = getVariant(product, size) ?? getDefaultVariant(product);
  const selectedAddOns = addOns.filter((addOn) => addOnIds.includes(addOn.id));
  const unitPrice = selectedAddOns.reduce(
    (sum, addOn) => addMoney(sum, addOn.price),
    variant.price,
  );
  const total = multiplyMoney(unitPrice, quantity);

  const whatsappMessage = t('whatsappMessage', {
    name: product.name[locale],
    size: t(`sizes.${variant.id}`),
    quantity,
    addOns: selectedAddOns.length
      ? t('whatsappAddOns', { list: selectedAddOns.map((addOn) => addOn.name[locale]).join(', ') })
      : '',
    price: formatMoney(total, locale),
  });

  return (
    <div className={styles.productPurchase}>
      <PriceTag price={variant.price} size="lg" />

      {hasSizeChoice(product) && (
        <VariantPicker variants={product.variants} value={size} onChange={setSize} />
      )}

      {addOns.length > 0 && <AddOnPicker addOns={addOns} value={addOnIds} onChange={setAddOnIds} />}

      <p className={styles.productPurchaseNote}>
        <Icon name="gift" size="sm" />
        {t('messageCardNote')}
      </p>

      <div className={styles.productPurchaseBuy}>
        <QuantitySelector value={quantity} onChange={setQuantity} />
        <Button
          size="lg"
          iconStart="bag"
          className={styles.productPurchaseAddToCart}
          disabled={!product.inStock}
          onClick={() => addToCart({ product, size: variant.id, addOns: selectedAddOns, quantity })}
        >
          {product.inStock ? t('addToCart') : t('soldOut')}
        </Button>
        <WishlistToggle
          productId={product.id}
          productName={product.name}
          variant="outline"
          className={styles.productPurchaseWishlist}
        />
      </div>

      <p className={styles.productPurchaseTotal} aria-live="polite">
        <span>{t('total')}</span>
        <strong>{formatMoney(total, locale)}</strong>
      </p>

      <a
        href={whatsappUrl({ phone: contact.whatsapp, message: whatsappMessage })}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.productPurchaseWhatsapp}
      >
        <Icon name="whatsapp" />
        {t('orderWhatsapp')}
      </a>
    </div>
  );
}

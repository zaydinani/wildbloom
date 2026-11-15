'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AddOnPicker,
  CartItem,
  OrderLineList,
  PriceTag,
  ProductGrid,
  QuantitySelector,
  VariantPicker,
  WishlistButton,
} from '@/components/commerce';
import { minorUnits } from '@/config/money';
import { cartLineKey, type CartLine } from '@/lib/cart';
import type { AddOn, Product, VariantSize } from '@/lib/data/types';
import { getDefaultVariant, hasSizeChoice } from '@/lib/product';
import styles from './Styleguide.module.scss';
import { Row, Section } from './StyleguideSection';

/** Demo cart line built from a real product (what the cart stores). */
function demoLine(product: Product, addOns: AddOn[], quantity: number): CartLine {
  const variant = getDefaultVariant(product);
  return {
    key: cartLineKey(
      product.id,
      variant.id,
      addOns.map((addOn) => addOn.id),
    ),
    productId: product.id,
    slug: product.slug,
    name: product.name,
    image: { src: product.images[0]?.src ?? '', alt: product.images[0]?.alt ?? product.name },
    size: variant.id,
    showSize: hasSizeChoice(product),
    unitPrice: variant.price,
    addOns: addOns.map(({ id, name, price }) => ({ id, name, price })),
    quantity,
  };
}

export type CommerceShowcaseProps = {
  products: Product[];
  addOns: AddOn[];
};

/** Every commerce/ component, fed with real catalogue data. Interactions are local only. */
export function CommerceShowcase({ products, addOns }: CommerceShowcaseProps) {
  const t = useTranslations('styleguide');
  const locale = useLocale();
  const [first] = products;
  const [size, setSize] = useState<VariantSize>(first ? getDefaultVariant(first).id : 'classic');
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>(['vase']);
  const [quantity, setQuantity] = useState(2);
  const [liked, setLiked] = useState<string[]>([]);

  if (!first) return null;

  const lines = [
    demoLine(first, addOns.slice(0, 1), quantity),
    ...products.slice(1, 2).map((product) => demoLine(product, [], 1)),
  ];
  const toggleLike = (id: string) =>
    setLiked((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  return (
    <Section id="commerce" title={t('sections.commerce')}>
      <Row label="PriceTag">
        <PriceTag price={minorUnits(35000)} size="sm" />
        <PriceTag price={minorUnits(35000)} from />
        <PriceTag price={minorUnits(29750)} compareAt={minorUnits(35000)} size="lg" />
      </Row>

      <Row label="WishlistButton">
        <div className={styles.styleguideDarkTile}>
          <WishlistButton
            active={liked.includes('demo-a')}
            onToggle={() => toggleLike('demo-a')}
            productName={t('sample.headingCard')}
          />
        </div>
        <WishlistButton
          variant="outline"
          active={liked.includes('demo-b')}
          onToggle={() => toggleLike('demo-b')}
          productName={t('sample.headingCard')}
        />
        <WishlistButton
          variant="outline"
          active
          onToggle={() => undefined}
          productName={t('sample.headingCard')}
        />
      </Row>

      <Row label="QuantitySelector">
        <QuantitySelector value={quantity} onChange={setQuantity} showLabel />
        <QuantitySelector size="sm" value={1} onChange={() => undefined} max={1} />
      </Row>

      <Row label="VariantPicker">
        <div className={styles.styleguideFullRow}>
          <VariantPicker variants={first.variants} value={size} onChange={setSize} />
        </div>
      </Row>

      <Row label="AddOnPicker">
        <div className={styles.styleguideFullRow}>
          <AddOnPicker addOns={addOns} value={selectedAddOns} onChange={setSelectedAddOns} />
        </div>
      </Row>

      <Row label="ProductCard / ProductGrid">
        <div className={styles.styleguideFullRow}>
          <ProductGrid
            products={products}
            renderAction={(product) => (
              <WishlistButton
                active={liked.includes(product.id)}
                onToggle={() => toggleLike(product.id)}
                productName={product.name[locale]}
              />
            )}
          />
        </div>
      </Row>

      <Row label="CartItem (compact / full)">
        <div className={styles.styleguideFullRow}>
          <div className={styles.styleguideCartDemo}>
            <CartItem line={lines[0]!} onQuantityChange={setQuantity} onRemove={() => undefined} />
            <CartItem
              variant="full"
              line={lines[0]!}
              onQuantityChange={setQuantity}
              onRemove={() => undefined}
            />
          </div>
        </div>
      </Row>

      <Row label="OrderLineList">
        <div className={styles.styleguideOrderDemo}>
          <OrderLineList lines={lines} />
        </div>
      </Row>
    </Section>
  );
}

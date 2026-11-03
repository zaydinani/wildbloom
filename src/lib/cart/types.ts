import type { Money } from '@/config/types';
import type { Localized } from '@/i18n/locales';
import type { VariantSize } from '@/lib/data/types';

/**
 * One cart line. It is a snapshot of what the customer chose, so the cart
 * renders instantly without fetching products. Two lines are merged when
 * they share the same `key` (same product, size and add-ons).
 */
export interface CartLine {
  key: string;
  productId: string;
  slug: string;
  name: Localized;
  image: { src: string; alt: Localized };
  size: VariantSize;
  /** False for single-size products: the size label is hidden. */
  showSize: boolean;
  /** Price of the chosen size, without add-ons. */
  unitPrice: Money;
  addOns: { id: string; name: Localized; price: Money }[];
  quantity: number;
}

export interface CartState {
  lines: CartLine[];
  /** Delivery zone picked in the cart, carried over to checkout. */
  zoneId?: string;
}

import { siteConfig } from '@/config/site.config';
import type { Money, SiteConfig } from '@/config/types';
import { addMoney, compareMoney, money, multiplyMoney, subtractMoney, sumMoney } from '@/lib/money';
import type { CartLine } from './types';

/** The delivery settings that affect prices. */
export type DeliveryPricing = Pick<SiteConfig['delivery'], 'fee' | 'freeAbove'>;

/** Most of one item a cart line can hold. */
export const MAX_LINE_QUANTITY = 20;

/** Stable identity of a product + size + add-ons combination. */
export function cartLineKey(productId: string, size: string, addOnIds: string[]): string {
  return [productId, size, [...addOnIds].sort().join('+')].join(':');
}

/** Price of one item including its add-ons. */
export function lineUnitTotal(line: CartLine): Money {
  return line.addOns.reduce((sum, addOn) => addMoney(sum, addOn.price), line.unitPrice);
}

export function lineTotal(line: CartLine): Money {
  return multiplyMoney(lineUnitTotal(line), line.quantity);
}

/** `currency` is what an empty cart adds up to. */
export function cartSubtotal(lines: CartLine[], currency: string): Money {
  return sumMoney(lines.map(lineTotal), currency);
}

export function cartItemCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/**
 * Delivery fee for an order: the city-wide fee, or nothing once the subtotal
 * reaches `freeAbove`. The shop's settings are the default, so tests can pass their own.
 */
export function getDeliveryFee(
  subtotal: Money,
  pricing: DeliveryPricing = siteConfig.delivery,
): Money {
  const { fee, freeAbove } = pricing;
  return freeAbove !== null && compareMoney(subtotal, freeAbove) >= 0
    ? money(0, fee.currency)
    : fee;
}

/** Amount left to reach free delivery, or null when it's disabled, reached or already free. */
export function amountToFreeDelivery(
  subtotal: Money,
  pricing: DeliveryPricing = siteConfig.delivery,
): Money | null {
  const { fee, freeAbove } = pricing;
  if (freeAbove === null || fee.amount === 0 || compareMoney(subtotal, freeAbove) >= 0) {
    return null;
  }
  return subtractMoney(freeAbove, subtotal);
}

/** What the customer pays. */
export function orderTotal(subtotal: Money, fee: Money): Money {
  return addMoney(subtotal, fee);
}

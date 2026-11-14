import {
  amountToFreeDelivery as sharedAmountToFreeDelivery,
  getDeliveryFee as sharedGetDeliveryFee,
  type DeliveryPricing,
  type Money,
} from '@wildbloom/shared';
import { siteConfig } from '@/config/site.config';

/*
 * Cart totals. The pricing rules live in @wildbloom/shared so the API prices
 * orders with exactly the same code; here they default to this shop's settings.
 */

export {
  cartLineKey,
  cartSubtotal,
  lineTotal,
  lineUnitTotal,
  MAX_LINE_QUANTITY,
  orderTotal,
} from '@wildbloom/shared';
export type { DeliveryPricing } from '@wildbloom/shared';

export function cartItemCount(lines: { quantity: number }[]): number {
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
  return sharedGetDeliveryFee(subtotal, pricing);
}

/** Amount left to reach free delivery, or null when it's disabled, reached or already free. */
export function amountToFreeDelivery(
  subtotal: Money,
  pricing: DeliveryPricing = siteConfig.delivery,
): Money | null {
  return sharedAmountToFreeDelivery(subtotal, pricing);
}

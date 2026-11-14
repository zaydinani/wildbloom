/*
 * Cart totals. The pricing rules live in @wildbloom/shared so the API prices
 * orders with exactly the same code. Pass the shop's delivery settings from
 * useSiteConfig() (client) or getSiteConfig() (server).
 */

export {
  amountToFreeDelivery,
  cartLineKey,
  cartSubtotal,
  getDeliveryFee,
  lineTotal,
  lineUnitTotal,
  MAX_LINE_QUANTITY,
  orderTotal,
} from '@wildbloom/shared';
export type { DeliveryPricing } from '@wildbloom/shared';

export function cartItemCount(lines: { quantity: number }[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

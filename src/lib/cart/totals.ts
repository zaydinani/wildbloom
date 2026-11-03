import { siteConfig } from '@/config/site.config';
import type { DeliveryZone, Money } from '@/config/types';
import type { CartLine } from './types';

/** Most of one item a cart line can hold. */
export const MAX_LINE_QUANTITY = 20;

/** Stable identity of a product + size + add-ons combination. */
export function cartLineKey(productId: string, size: string, addOnIds: string[]): string {
  return [productId, size, [...addOnIds].sort().join('+')].join(':');
}

/** Price of one item including its add-ons. */
export function lineUnitTotal(line: CartLine): Money {
  return line.unitPrice + line.addOns.reduce((sum, addOn) => sum + addOn.price, 0);
}

export function lineTotal(line: CartLine): Money {
  return lineUnitTotal(line) * line.quantity;
}

export function cartSubtotal(lines: CartLine[]): Money {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function cartItemCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function findZone(zoneId: string | undefined): DeliveryZone | undefined {
  return siteConfig.delivery.zones.find((zone) => zone.id === zoneId);
}

/**
 * Delivery fee for a zone, honouring the free-delivery threshold.
 * `null` when no zone is chosen yet.
 */
export function deliveryFee(zoneId: string | undefined, subtotal: Money): Money | null {
  const zone = findZone(zoneId);
  if (!zone) return null;
  const threshold = siteConfig.delivery.freeDeliveryThreshold;
  return threshold !== null && subtotal >= threshold ? 0 : zone.fee;
}

/** Amount left to reach free delivery, or null when free delivery is disabled / reached. */
export function amountToFreeDelivery(subtotal: Money): Money | null {
  const threshold = siteConfig.delivery.freeDeliveryThreshold;
  return threshold === null || subtotal >= threshold ? null : threshold - subtotal;
}

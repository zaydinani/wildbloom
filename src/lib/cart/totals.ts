import type { DeliveryZone, Money, SiteConfig } from '@/config/types';
import {
  addMoney,
  compareMoney,
  maxMoney,
  minMoney,
  money,
  multiplyMoney,
  subtractMoney,
  sumMoney,
} from '@/lib/money';
import type { CartLine } from './types';

/** The delivery settings that affect prices. */
export type DeliveryPricing = Pick<SiteConfig['delivery'], 'zones' | 'freeDeliveryThreshold'>;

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

export function findZone(
  zones: DeliveryZone[],
  zoneId: string | undefined,
): DeliveryZone | undefined {
  return zones.find((zone) => zone.id === zoneId);
}

/**
 * Delivery fee for a zone, honouring the free-delivery threshold.
 * `null` when no zone is chosen yet.
 */
export function deliveryFee(
  pricing: DeliveryPricing,
  zoneId: string | undefined,
  subtotal: Money,
): Money | null {
  const zone = findZone(pricing.zones, zoneId);
  if (!zone) return null;
  const threshold = pricing.freeDeliveryThreshold;
  return threshold !== null && compareMoney(subtotal, threshold) >= 0
    ? money(0, subtotal.currency)
    : zone.fee;
}

/** Amount left to reach free delivery, or null when free delivery is disabled / reached. */
export function amountToFreeDelivery(pricing: DeliveryPricing, subtotal: Money): Money | null {
  const threshold = pricing.freeDeliveryThreshold;
  return threshold === null || compareMoney(subtotal, threshold) >= 0
    ? null
    : subtractMoney(threshold, subtotal);
}

/** What the customer pays. Before a zone is chosen, the fee simply isn't counted yet. */
export function orderTotal(subtotal: Money, fee: Money | null): Money {
  return fee ? addMoney(subtotal, fee) : subtotal;
}

/** Lowest and highest delivery fee, for copy like "from 20 to 40 MAD". */
export function deliveryFeeRange(zones: DeliveryZone[]): { min: Money; max: Money } {
  const fees = zones.map((zone) => zone.fee);
  return { min: minMoney(fees), max: maxMoney(fees) };
}

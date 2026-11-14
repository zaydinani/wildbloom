import type { DeliverySettings } from './delivery';
import {
  addMoney,
  compareMoney,
  money,
  multiplyMoney,
  subtractMoney,
  sumMoney,
  type Money,
} from './money';

/*
 * Order pricing, shared so the cart, the checkout summary and the API's order
 * endpoint compute exactly the same totals. Pure functions: the shop's prices
 * and delivery settings are passed in.
 */

/** The delivery settings that affect prices. */
export type DeliveryPricing = Pick<DeliverySettings, 'fee' | 'freeAbove'>;

/** What a line needs to be priced. A cart line has this shape, and so does a server-side order line. */
export interface PricedLine {
  /** Price of the chosen size, without add-ons. */
  unitPrice: Money;
  addOns: { price: Money }[];
  quantity: number;
}

/** Price of one item including its add-ons. */
export function lineUnitTotal(line: PricedLine): Money {
  return line.addOns.reduce((sum, addOn) => addMoney(sum, addOn.price), line.unitPrice);
}

export function lineTotal(line: PricedLine): Money {
  return multiplyMoney(lineUnitTotal(line), line.quantity);
}

/** `currency` is what an empty cart adds up to. */
export function cartSubtotal(lines: PricedLine[], currency: string): Money {
  return sumMoney(lines.map(lineTotal), currency);
}

/** Delivery fee for an order: the city-wide fee, or nothing once the subtotal reaches `freeAbove`. */
export function getDeliveryFee(subtotal: Money, pricing: DeliveryPricing): Money {
  const { fee, freeAbove } = pricing;
  return freeAbove !== null && compareMoney(subtotal, freeAbove) >= 0
    ? money(0, fee.currency)
    : fee;
}

/** Amount left to reach free delivery, or null when it's disabled, reached or already free. */
export function amountToFreeDelivery(subtotal: Money, pricing: DeliveryPricing): Money | null {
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

/** Subtotal, delivery fee and total of an order, in one call. */
export function priceOrder(lines: PricedLine[], currency: string, pricing: DeliveryPricing) {
  const subtotal = cartSubtotal(lines, currency);
  const deliveryFee = getDeliveryFee(subtotal, pricing);
  return { subtotal, deliveryFee, total: orderTotal(subtotal, deliveryFee) };
}

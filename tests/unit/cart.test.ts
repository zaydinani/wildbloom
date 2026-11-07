import { describe, expect, it } from 'vitest';
import {
  amountToFreeDelivery,
  cartItemCount,
  cartLineKey,
  cartSubtotal,
  deliveryFee,
  deliveryFeeRange,
  findZone,
  lineTotal,
  lineUnitTotal,
  orderTotal,
  type CartLine,
  type DeliveryPricing,
} from '@/lib/cart';
import { money } from '@/lib/money';

const mad = (amount: number) => money(amount, 'MAD');
const name = { fr: 'Nom', en: 'Name' };

function line(overrides: Partial<CartLine> = {}): CartLine {
  return {
    key: 'k',
    productId: 'p',
    slug: 's',
    name,
    image: { src: '/a.jpg', alt: name },
    size: 'classic',
    showSize: true,
    unitPrice: mad(30000),
    addOns: [],
    quantity: 1,
    ...overrides,
  };
}

const zones = [
  { id: 'near', name, fee: mad(2000) },
  { id: 'far', name, fee: mad(4000) },
];
const noFreeDelivery: DeliveryPricing = { zones, freeDeliveryThreshold: null };
const freeFrom500: DeliveryPricing = { zones, freeDeliveryThreshold: mad(50000) };

describe('line totals', () => {
  it('adds add-ons to the unit price', () => {
    const withAddOns = line({
      addOns: [
        { id: 'vase', name, price: mad(12000) },
        { id: 'card', name, price: mad(3000) },
      ],
    });
    expect(lineUnitTotal(withAddOns)).toEqual(mad(45000));
  });

  it('multiplies by quantity, add-ons included', () => {
    const addOns = [{ id: 'vase', name, price: mad(12000) }];
    expect(lineTotal(line({ quantity: 3, addOns }))).toEqual(mad(126000));
  });
});

describe('cart totals', () => {
  it('sums every line', () => {
    const lines = [line({ quantity: 2 }), line({ unitPrice: mad(15000) })];
    expect(cartSubtotal(lines, 'MAD')).toEqual(mad(75000));
    expect(cartItemCount(lines)).toBe(3);
  });

  it('is zero for an empty cart', () => {
    expect(cartSubtotal([], 'MAD')).toEqual(mad(0));
    expect(cartItemCount([])).toBe(0);
  });
});

describe('cartLineKey', () => {
  it('ignores the order add-ons were picked in', () => {
    expect(cartLineKey('p', 'classic', ['a', 'b'])).toBe(cartLineKey('p', 'classic', ['b', 'a']));
  });

  it('separates sizes and add-on choices', () => {
    const base = cartLineKey('p', 'classic', []);
    expect(cartLineKey('p', 'grand', [])).not.toBe(base);
    expect(cartLineKey('p', 'classic', ['a'])).not.toBe(base);
  });

  it('does not change the caller’s list', () => {
    const addOnIds = ['b', 'a'];
    cartLineKey('p', 'classic', addOnIds);
    expect(addOnIds).toEqual(['b', 'a']);
  });
});

describe('delivery fees', () => {
  it('finds zones by id', () => {
    expect(findZone(zones, 'far')?.fee).toEqual(mad(4000));
    expect(findZone(zones, 'nowhere')).toBeUndefined();
    expect(findZone(zones, undefined)).toBeUndefined();
  });

  it('charges the fee of the chosen zone', () => {
    expect(deliveryFee(noFreeDelivery, 'near', mad(10000))).toEqual(mad(2000));
    expect(deliveryFee(noFreeDelivery, 'far', mad(10000))).toEqual(mad(4000));
  });

  it('is null until a known zone is chosen', () => {
    expect(deliveryFee(noFreeDelivery, undefined, mad(10000))).toBeNull();
    expect(deliveryFee(noFreeDelivery, 'nowhere', mad(10000))).toBeNull();
  });

  it('never makes delivery free when the threshold is disabled', () => {
    expect(deliveryFee(noFreeDelivery, 'near', mad(99999999))).toEqual(mad(2000));
  });

  it('is free from the threshold upwards, not below it', () => {
    expect(deliveryFee(freeFrom500, 'near', mad(49999))).toEqual(mad(2000));
    expect(deliveryFee(freeFrom500, 'near', mad(50000))).toEqual(mad(0));
    expect(deliveryFee(freeFrom500, 'near', mad(50001))).toEqual(mad(0));
  });

  it('says how much is left to reach free delivery', () => {
    expect(amountToFreeDelivery(freeFrom500, mad(30000))).toEqual(mad(20000));
    expect(amountToFreeDelivery(freeFrom500, mad(50000))).toBeNull();
    expect(amountToFreeDelivery(noFreeDelivery, mad(30000))).toBeNull();
  });

  it('reports the lowest and highest fee', () => {
    expect(deliveryFeeRange(zones)).toEqual({ min: mad(2000), max: mad(4000) });
  });
});

describe('orderTotal', () => {
  it('adds the fee', () => {
    expect(orderTotal(mad(10000), mad(2000))).toEqual(mad(12000));
  });

  it('leaves out a fee that is not known yet', () => {
    expect(orderTotal(mad(10000), null)).toEqual(mad(10000));
  });

  it('counts free delivery as nothing', () => {
    expect(orderTotal(mad(10000), mad(0))).toEqual(mad(10000));
  });
});

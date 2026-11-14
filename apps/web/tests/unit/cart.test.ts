import { describe, expect, it } from 'vitest';
import { siteConfig } from '@/config/site.config';
import {
  amountToFreeDelivery,
  cartItemCount,
  cartLineKey,
  cartSubtotal,
  getDeliveryFee,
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

const fixedFee: DeliveryPricing = { fee: mad(3000), freeAbove: null };
const freeFrom500: DeliveryPricing = { fee: mad(3000), freeAbove: mad(50000) };
const alwaysFree: DeliveryPricing = { fee: mad(0), freeAbove: null };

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

describe('getDeliveryFee', () => {
  it('charges the same fee for any order', () => {
    expect(getDeliveryFee(mad(1000), fixedFee)).toEqual(mad(3000));
    expect(getDeliveryFee(mad(99999999), fixedFee)).toEqual(mad(3000));
  });

  it('is free when the fee is zero', () => {
    expect(getDeliveryFee(mad(1000), alwaysFree)).toEqual(mad(0));
  });

  it('becomes free from the freeAbove amount, not below it', () => {
    expect(getDeliveryFee(mad(49999), freeFrom500)).toEqual(mad(3000));
    expect(getDeliveryFee(mad(50000), freeFrom500)).toEqual(mad(0));
    expect(getDeliveryFee(mad(50001), freeFrom500)).toEqual(mad(0));
  });

  it('keeps the fee’s currency when delivery is free', () => {
    expect(getDeliveryFee(mad(60000), freeFrom500).currency).toBe('MAD');
  });

  it('applies the shop’s own settings', () => {
    const { fee, freeAbove } = siteConfig.delivery;
    expect(getDeliveryFee(money(0, fee.currency), siteConfig.delivery)).toEqual(
      fee.amount === 0 ? money(0, fee.currency) : fee,
    );
    if (freeAbove) expect(getDeliveryFee(freeAbove, siteConfig.delivery).amount).toBe(0);
  });
});

describe('amountToFreeDelivery', () => {
  it('says how much is left to reach free delivery', () => {
    expect(amountToFreeDelivery(mad(30000), freeFrom500)).toEqual(mad(20000));
    expect(amountToFreeDelivery(mad(49999), freeFrom500)).toEqual(mad(1));
  });

  it('has nothing left to say once free delivery is reached', () => {
    expect(amountToFreeDelivery(mad(50000), freeFrom500)).toBeNull();
  });

  it('has nothing to say when free delivery is disabled or always free', () => {
    expect(amountToFreeDelivery(mad(30000), fixedFee)).toBeNull();
    expect(amountToFreeDelivery(mad(30000), alwaysFree)).toBeNull();
  });
});

describe('orderTotal', () => {
  it('adds the fee', () => {
    expect(orderTotal(mad(10000), mad(2000))).toEqual(mad(12000));
  });

  it('counts free delivery as nothing', () => {
    expect(orderTotal(mad(10000), mad(0))).toEqual(mad(10000));
  });
});

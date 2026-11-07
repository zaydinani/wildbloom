import { describe, expect, it } from 'vitest';
import { minorUnits } from '@/config/money';
import { formatMoney } from '@/lib/format/money';
import {
  addMoney,
  compareMoney,
  isSameMoney,
  maxMoney,
  minMoney,
  money,
  multiplyMoney,
  subtractMoney,
  sumMoney,
} from '@/lib/money';

const mad = (amount: number) => money(amount, 'MAD');
const eur = (amount: number) => money(amount, 'EUR');

// Browsers separate amount and currency with various non-breaking spaces.
const plain = (text: string) => text.replace(/[  ]/g, ' ');

describe('money arithmetic', () => {
  it('adds, subtracts and multiplies in minor units', () => {
    expect(addMoney(mad(1050), mad(250))).toEqual(mad(1300));
    expect(subtractMoney(mad(1050), mad(250))).toEqual(mad(800));
    expect(multiplyMoney(mad(1050), 3)).toEqual(mad(3150));
  });

  it('stays exact where decimal arithmetic would drift', () => {
    // 0.1 + 0.2 in major units is the classic float error.
    expect(addMoney(mad(10), mad(20))).toEqual(mad(30));
  });

  it('sums a list, and an empty list adds up to zero in the given currency', () => {
    expect(sumMoney([mad(100), mad(200), mad(300)], 'MAD')).toEqual(mad(600));
    expect(sumMoney([], 'MAD')).toEqual(mad(0));
  });

  it('refuses to mix currencies', () => {
    expect(() => addMoney(mad(100), eur(100))).toThrow(/Currency mismatch/);
    expect(() => subtractMoney(mad(100), eur(100))).toThrow(/Currency mismatch/);
    expect(() => compareMoney(mad(100), eur(100))).toThrow(/Currency mismatch/);
    expect(() => sumMoney([eur(100)], 'MAD')).toThrow(/Currency mismatch/);
  });

  it('compares and finds extremes', () => {
    expect(compareMoney(mad(100), mad(200))).toBeLessThan(0);
    expect(compareMoney(mad(200), mad(100))).toBeGreaterThan(0);
    expect(compareMoney(mad(100), mad(100))).toBe(0);
    expect(minMoney([mad(300), mad(100), mad(200)])).toEqual(mad(100));
    expect(maxMoney([mad(300), mad(100), mad(200)])).toEqual(mad(300));
  });

  it('throws on the extremes of an empty list', () => {
    expect(() => minMoney([])).toThrow();
    expect(() => maxMoney([])).toThrow();
  });

  it('treats equal amounts in different currencies as different', () => {
    expect(isSameMoney(mad(100), mad(100))).toBe(true);
    expect(isSameMoney(mad(100), mad(200))).toBe(false);
    expect(isSameMoney(mad(100), eur(100))).toBe(false);
  });
});

describe('minorUnits', () => {
  it('builds a price in the shop currency', () => {
    expect(minorUnits(2000)).toEqual({ amount: 2000, currency: 'MAD' });
  });
});

describe('formatMoney', () => {
  it('formats whole amounts without decimals', () => {
    expect(plain(formatMoney(mad(49000), 'fr'))).toBe('490 MAD');
    expect(plain(formatMoney(mad(49000), 'en'))).toBe('MAD 490');
  });

  it('shows two decimals only when there are cents', () => {
    expect(plain(formatMoney(mad(49050), 'fr'))).toBe('490,50 MAD');
    expect(plain(formatMoney(mad(49050), 'en'))).toBe('MAD 490.50');
    expect(plain(formatMoney(mad(49005), 'en'))).toBe('MAD 490.05');
  });

  it('groups thousands the local way', () => {
    expect(plain(formatMoney(mad(100000), 'fr'))).toBe('1.000 MAD');
    expect(plain(formatMoney(mad(100000), 'en'))).toBe('MAD 1,000');
  });

  it('handles zero', () => {
    expect(plain(formatMoney(mad(0), 'fr'))).toBe('0 MAD');
  });

  it('uses the currency stored with the price', () => {
    expect(plain(formatMoney(eur(1000), 'en'))).toBe('€10');
  });
});

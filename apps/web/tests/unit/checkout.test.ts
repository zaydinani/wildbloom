import { afterEach, describe, expect, it, vi } from 'vitest';
import { minorUnits } from '@/config/money';
import { siteConfig } from '@/config/site.config';
import {
  buildOrderDraft,
  initialForm,
  slotForDate,
  validateStep,
} from '@/features/checkout/checkoutLogic';
import type { CheckoutForm } from '@/features/checkout/form';
import { revalidateCart } from '@/features/checkout/revalidateCart';
import { customerSchema, toFieldErrors } from '@/features/checkout/schema';
import { contactSchema } from '@/features/contact/schema';
import type { CartLine } from '@/lib/cart';
import type { ShopClock } from '@/lib/delivery/schedule';

/** A Tuesday at 10:00: today's morning slot has passed, the afternoon is still bookable. */
const clock: ShopClock = { date: '2026-11-10', minutes: 600 };
const name = { fr: 'Nom', en: 'Name' };

function filledForm(overrides: Partial<CheckoutForm['delivery']> = {}): CheckoutForm {
  const form = initialForm(clock, siteConfig);
  return {
    customer: { fullName: 'Salma Test', phone: '06 12 34 56 78', email: '' },
    delivery: {
      ...form.delivery,
      recipientName: 'Yassine Test',
      recipientPhone: '0712345678',
      address: '12 Boulevard Pasteur',
      ...overrides,
    },
    acceptTerms: true,
  };
}

function line(overrides: Partial<CartLine> = {}): CartLine {
  return {
    key: 'k',
    productId: 'p-1',
    slug: 's',
    name,
    image: { src: '/a.jpg', alt: name },
    size: 'classic',
    showSize: true,
    unitPrice: minorUnits(49000),
    addOns: [],
    quantity: 1,
    ...overrides,
  };
}

describe('customer step', () => {
  const errorsFor = (customer: Partial<CheckoutForm['customer']>) =>
    validateStep(
      { ...filledForm(), customer: { ...filledForm().customer, ...customer } },
      0,
      clock,
      siteConfig,
    );

  it('accepts a complete customer', () => {
    expect(errorsFor({})).toEqual({});
  });

  it('requires a name and a phone', () => {
    expect(errorsFor({ fullName: '', phone: '' })).toEqual({
      fullName: 'required',
      phone: 'required',
    });
    expect(errorsFor({ fullName: 'A' })).toEqual({ fullName: 'tooShort' });
    expect(errorsFor({ fullName: '   ' })).toEqual({ fullName: 'required' });
  });

  it('accepts international numbers, since the sender may be abroad', () => {
    expect(errorsFor({ phone: '+33 6 12 34 56 78' })).toEqual({});
  });

  it('rejects malformed phone numbers', () => {
    expect(errorsFor({ phone: '12' })).toEqual({ phone: 'phone' });
    expect(errorsFor({ phone: 'not a number' })).toEqual({ phone: 'phone' });
  });

  it('treats the email as optional but checks it when given', () => {
    expect(errorsFor({ email: '' })).toEqual({});
    expect(errorsFor({ email: 'salma@example.com' })).toEqual({});
    expect(errorsFor({ email: 'nope' })).toEqual({ email: 'email' });
  });

  it('cleans the phone number while parsing', () => {
    expect(customerSchema.parse(filledForm().customer).phone).toBe('0612345678');
  });
});

describe('delivery step', () => {
  const errorsFor = (delivery: Partial<CheckoutForm['delivery']>) =>
    validateStep(filledForm(delivery), 1, clock, siteConfig);

  it('accepts a complete delivery', () => {
    expect(errorsFor({})).toEqual({});
  });

  it('requires an address long enough to find', () => {
    expect(errorsFor({ address: '' })).toEqual({ address: 'required' });
    expect(errorsFor({ address: 'Rue' })).toEqual({ address: 'tooShort' });
  });

  it('accepts Moroccan recipient numbers in every format', () => {
    for (const recipientPhone of [
      '0612345678',
      '06 12 34 56 78',
      '+212612345678',
      '00212612345678',
    ]) {
      expect(errorsFor({ recipientPhone })).toEqual({});
    }
  });

  it('rejects recipient numbers the courier could not call', () => {
    expect(errorsFor({ recipientPhone: '+33612345678' })).toEqual({ recipientPhone: 'localPhone' });
    expect(errorsFor({ recipientPhone: '0412345678' })).toEqual({ recipientPhone: 'localPhone' });
  });

  it('rejects a slot that has passed', () => {
    expect(errorsFor({ slotId: 'morning' })).toEqual({ slotId: 'slotUnavailable' });
  });

  it('requires a date and a slot', () => {
    expect(errorsFor({ date: '' })).toMatchObject({ date: 'date' });
    expect(errorsFor({ slotId: '' })).toMatchObject({ slotId: 'slot' });
  });

  it('limits the gift message', () => {
    expect(errorsFor({ giftMessage: 'x'.repeat(200) })).toEqual({});
    expect(errorsFor({ giftMessage: 'x'.repeat(201) })).toEqual({ giftMessage: 'tooLong' });
  });

  it('uses the customer as recipient when sending to self', () => {
    expect(errorsFor({ sendToSelf: true, recipientName: '', recipientPhone: '' })).toEqual({});
  });

  it('reports a foreign customer number on the checkbox, since recipient fields are hidden', () => {
    const form = filledForm({ sendToSelf: true });
    form.customer.phone = '+33612345678';
    expect(validateStep(form, 1, clock, siteConfig)).toEqual({ sendToSelf: 'selfPhoneNotLocal' });
  });
});

describe('review step', () => {
  it('requires accepting the terms', () => {
    expect(validateStep({ ...filledForm(), acceptTerms: false }, 2, clock, siteConfig)).toEqual({
      acceptTerms: 'terms',
    });
    expect(validateStep(filledForm(), 2, clock, siteConfig)).toEqual({});
  });
});

describe('initial choices', () => {
  it('preselects today and its first bookable slot', () => {
    const { delivery } = initialForm(clock, siteConfig);
    expect(delivery).toMatchObject({ date: '2026-11-10', slotId: 'afternoon' });
  });

  it('moves to tomorrow morning after the cutoff', () => {
    const { delivery } = initialForm({ date: '2026-11-10', minutes: 15 * 60 }, siteConfig);
    expect(delivery).toMatchObject({ date: '2026-11-11', slotId: 'morning' });
  });

  it('keeps the chosen slot when the new day still offers it', () => {
    expect(slotForDate('2026-11-11', 'evening', clock, siteConfig)).toBe('evening');
  });

  it('falls back to the first bookable slot otherwise', () => {
    expect(slotForDate('2026-11-10', 'morning', clock, siteConfig)).toBe('afternoon');
  });
});

describe('buildOrderDraft', () => {
  const addOns = [{ id: 'vase', name, price: minorUnits(12000) }];
  const lines = [line({ quantity: 2, addOns })];

  it('delivers free once the order reaches freeAbove', () => {
    const draft = buildOrderDraft(filledForm(), lines, clock, 'fr', siteConfig);
    expect(draft.subtotal).toEqual(minorUnits(122000));
    expect(draft.deliveryFee).toEqual(minorUnits(0));
    expect(draft.total).toEqual(minorUnits(122000));
    expect(draft.paymentMethod).toBe('cod');
  });

  it('charges the city-wide fee below freeAbove', () => {
    const draft = buildOrderDraft(
      filledForm(),
      [line({ unitPrice: minorUnits(25000) })],
      clock,
      'fr',
      siteConfig,
    );
    expect(draft.deliveryFee).toEqual(siteConfig.delivery.fee);
    expect(draft.total).toEqual(minorUnits(25000 + siteConfig.delivery.fee.amount));
  });

  it('keeps the slot, address and cleaned contact details', () => {
    const draft = buildOrderDraft(filledForm(), lines, clock, 'en', siteConfig);
    expect(draft.locale).toBe('en');
    expect(draft.customer).toEqual({
      fullName: 'Salma Test',
      phone: '0612345678',
      email: undefined,
    });
    expect(draft.delivery.address).toBe('12 Boulevard Pasteur');
    expect(draft.delivery.slot).toEqual({ id: 'afternoon', start: '12:00', end: '16:00' });
    expect(draft.delivery.recipient).toEqual({ name: 'Yassine Test', phone: '0712345678' });
  });

  it('copies the customer when sending to self', () => {
    const draft = buildOrderDraft(filledForm({ sendToSelf: true }), lines, clock, 'fr', siteConfig);
    expect(draft.delivery.recipient).toEqual({ name: 'Salma Test', phone: '0612345678' });
  });

  it('leaves empty optional text out', () => {
    const { delivery } = buildOrderDraft(filledForm(), lines, clock, 'fr', siteConfig);
    expect(delivery.instructions).toBeUndefined();
    expect(delivery.giftMessage).toBeUndefined();
  });

  it('refuses an invalid form rather than placing a bad order', () => {
    expect(() =>
      buildOrderDraft(filledForm({ address: '' }), lines, clock, 'fr', siteConfig),
    ).toThrow();
  });
});

describe('toFieldErrors', () => {
  it('keeps the first error of each field', () => {
    const result = customerSchema.safeParse({ fullName: '', phone: '', email: 'x' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error)).toEqual({
        fullName: 'required',
        phone: 'required',
        email: 'email',
      });
    }
  });
});

describe('contact form', () => {
  const valid = { topic: 'order', name: 'Salma', phone: '', message: 'Bonjour, une question.' };
  const firstError = (values: object) => {
    const result = contactSchema.safeParse({ ...valid, ...values });
    return result.success ? null : result.error.issues[0]?.message;
  };

  it('accepts a complete message', () => {
    expect(firstError({})).toBeNull();
  });

  it('checks the name and the message length', () => {
    expect(firstError({ name: 'A' })).toBe('name');
    expect(firstError({ message: 'Court' })).toBe('message');
    expect(firstError({ message: 'x'.repeat(1001) })).toBe('tooLong');
  });

  it('rejects unknown topics', () => {
    expect(contactSchema.safeParse({ ...valid, topic: 'spam' }).success).toBe(false);
  });
});

describe('revalidateCart', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubCatalogue(products: object[], addOns: object[] = [], ok = true) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok, json: async () => ({ products, addOns }) })),
    );
  }
  const product = (price: number, inStock = true) => ({
    id: 'p-1',
    inStock,
    variants: [{ id: 'classic', price: minorUnits(price) }],
  });

  it('leaves an up-to-date cart alone', async () => {
    stubCatalogue([product(49000)]);
    const result = await revalidateCart([line()]);
    expect(result).toMatchObject({ pricesChanged: false, removed: [] });
    expect(result.lines[0]?.unitPrice).toEqual(minorUnits(49000));
  });

  it('corrects a price that changed', async () => {
    stubCatalogue([product(55000)]);
    const result = await revalidateCart([line()]);
    expect(result.pricesChanged).toBe(true);
    expect(result.lines[0]?.unitPrice).toEqual(minorUnits(55000));
  });

  it('corrects a tampered add-on price', async () => {
    stubCatalogue([product(49000)], [{ id: 'vase', name, price: minorUnits(12000) }]);
    const tampered = line({ addOns: [{ id: 'vase', name, price: minorUnits(1) }] });
    const result = await revalidateCart([tampered]);
    expect(result.pricesChanged).toBe(true);
    expect(result.lines[0]?.addOns[0]?.price).toEqual(minorUnits(12000));
  });

  it('flags an add-on that no longer exists', async () => {
    stubCatalogue([product(49000)]);
    const result = await revalidateCart([
      line({ addOns: [{ id: 'gone', name, price: minorUnits(100) }] }),
    ]);
    expect(result.pricesChanged).toBe(true);
    expect(result.lines[0]?.addOns).toEqual([]);
  });

  it('removes products that are gone or sold out', async () => {
    stubCatalogue([]);
    expect((await revalidateCart([line()])).removed).toHaveLength(1);
    stubCatalogue([product(49000, false)]);
    const result = await revalidateCart([line()]);
    expect(result.removed).toHaveLength(1);
    expect(result.lines).toEqual([]);
  });

  it('removes a size that no longer exists', async () => {
    stubCatalogue([product(49000)]);
    expect((await revalidateCart([line({ size: 'grand' })])).removed).toHaveLength(1);
  });

  it('fails loudly when prices cannot be checked', async () => {
    stubCatalogue([], [], false);
    await expect(revalidateCart([line()])).rejects.toThrow();
  });
});

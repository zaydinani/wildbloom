import type { OrderDraft, PublicSettings } from '@wildbloom/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { siteConfig } from '@/config/site.config';
import { withApiSettings } from '@/lib/data/settings';
import { OrderFailedError, submitOrder } from '@/lib/orders';

afterEach(() => vi.unstubAllGlobals());

const mad = (amount: number) => ({ amount, currency: 'MAD' });

describe('withApiSettings', () => {
  const settings: PublicSettings = {
    shopName: 'Autre nom',
    currency: 'MAD',
    timeZone: 'Africa/Casablanca',
    contact: { phone: '+212 5 00 00 00 00', email: 'shop@example.com', whatsapp: '212500000000' },
    address: {
      streetAddress: '1 Rue Test',
      postalCode: '90010',
      city: { fr: 'Tétouan', en: 'Tetouan' },
    },
    localPhonePattern: '^0[5-7]\\d{8}$',
    hours: [{ days: ['Mo'], opens: '08:00', closes: '18:00' }],
    delivery: { ...siteConfig.delivery, fee: mad(4000), city: { fr: 'Tétouan', en: 'Tetouan' } },
  };

  it('takes what the API owns from the API', () => {
    const merged = withApiSettings(siteConfig, settings);
    expect(merged.delivery.fee).toEqual(mad(4000));
    expect(merged.location.city).toEqual({ fr: 'Tétouan', en: 'Tetouan' });
    expect(merged.location.streetAddress).toBe('1 Rue Test');
    expect(merged.location.localPhonePattern).toBe('^0[5-7]\\d{8}$');
    expect(merged.contact.whatsapp).toBe('212500000000');
    expect(merged.hours).toEqual(settings.hours);
  });

  it('keeps what belongs to the site build', () => {
    const merged = withApiSettings(siteConfig, settings);
    expect(merged.name).toBe(siteConfig.name);
    expect(merged.url).toBe(siteConfig.url);
    expect(merged.logo).toBe(siteConfig.logo);
    expect(merged.location.geo).toEqual(siteConfig.location.geo);
    expect(merged.social).toBe(siteConfig.social);
  });
});

describe('submitOrder', () => {
  const draft: OrderDraft = {
    locale: 'fr',
    customer: { fullName: 'Salma Test', phone: '0612345678' },
    delivery: {
      date: '2026-11-17',
      slot: { id: 'afternoon', start: '12:00', end: '16:00' },
      recipient: { name: 'Yassine Test', phone: '0712345678' },
      address: '12 Boulevard Pasteur',
      anonymous: false,
    },
    lines: [
      {
        key: 'p-001:deluxe:vase',
        productId: 'p-001',
        slug: 'jardin-d-ete',
        name: { fr: 'Jardin', en: 'Garden' },
        image: { src: '/x.jpg', alt: { fr: 'x', en: 'x' } },
        size: 'deluxe',
        showSize: true,
        unitPrice: mad(45000),
        addOns: [{ id: 'vase', name: { fr: 'Vase', en: 'Vase' }, price: mad(12000) }],
        quantity: 2,
      },
    ],
    subtotal: mad(114000),
    deliveryFee: mad(0),
    total: mad(114000),
    paymentMethod: 'cod',
  };

  const respond = (status: number, body: unknown) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }));

  it('sends choices only, the key, and the total the customer saw', async () => {
    const fetchMock = respond(201, { order: { number: 'WB-261117-ABCD' } });
    vi.stubGlobal('fetch', fetchMock);
    const order = await submitOrder('http://api.test', draft, 'key-0123456789abcdef');

    expect(order.number).toBe('WB-261117-ABCD');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://api.test/api/orders');
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe('key-0123456789abcdef');
    const body = JSON.parse(String(init.body));
    expect(body.lines).toEqual([
      { productId: 'p-001', size: 'deluxe', addOnIds: ['vase'], quantity: 2 },
    ]);
    expect(body.delivery.slotId).toBe('afternoon');
    expect(body.expectedTotal).toEqual(mad(114000));
    // No unit prices, no subtotal: the API prices the order itself.
    expect(JSON.stringify(body.lines)).not.toContain('amount');
    expect(body.subtotal).toBeUndefined();
  });

  it('turns an API refusal into its code', async () => {
    vi.stubGlobal('fetch', respond(409, { error: { code: 'SLOT_UNAVAILABLE', message: '…' } }));
    await expect(submitOrder('http://api.test', draft, 'key-0123456789abcdef')).rejects.toEqual(
      new OrderFailedError('SLOT_UNAVAILABLE', true),
    );
  });

  it('reports an unreachable or failing API as UNAVAILABLE, safe to retry with the same key', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('fetch failed'))),
    );
    const network = await submitOrder('http://api.test', draft, 'k'.repeat(16)).catch((e) => e);
    expect(network).toMatchObject({ code: 'UNAVAILABLE', refused: false });

    vi.stubGlobal('fetch', respond(500, { error: { code: 'INTERNAL_ERROR' } }));
    const server = await submitOrder('http://api.test', draft, 'k'.repeat(16)).catch((e) => e);
    expect(server).toMatchObject({ code: 'UNAVAILABLE', refused: false });
  });
});

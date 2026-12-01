import type { Order } from '@wildbloom/shared';
import { isWeakSecret } from '@wildbloom/shared';
import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';
import { createConsoleMail } from '../src/lib/mail/consoleMail';
import {
  customerOrderEmail,
  escapeHtml,
  formatDate,
  ownerOrderEmail,
} from '../src/lib/mail/orderEmails';

const required = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'a-test-secret-that-is-at-least-32-chars',
};

const production = {
  ...required,
  NODE_ENV: 'production',
  JWT_SECRET: 'Kf8wQ2zLm9VbX4cRt7YpN1dHs6JgE3uA',
  REVALIDATE_SECRET: 'rV9mK2xQ7tLp4WbN8cZs',
  WEB_ORIGIN: 'https://shop.example.com',
  API_PUBLIC_URL: 'https://api.shop.example.com',
};

describe('weak secrets', () => {
  it('spots placeholders and values with too little variety', () => {
    expect(isWeakSecret('replace-with-at-least-32-random-characters')).toBe(true);
    expect(isWeakSecret('change-me-please-123')).toBe(true);
    expect(isWeakSecret('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')).toBe(true);
    expect(isWeakSecret('abababababababababababababababab')).toBe(true);
    expect(isWeakSecret('Kf8wQ2zLm9VbX4cRt7YpN1dHs6JgE3uA')).toBe(false);
  });
});

describe('production environment', () => {
  it('starts with strong secrets and https addresses', () => {
    expect(loadEnv(production)).toMatchObject({ NODE_ENV: 'production' });
  });

  it('refuses weak or example secrets', () => {
    expect(() => loadEnv({ ...production, JWT_SECRET: 'a'.repeat(40) })).toThrow(/JWT_SECRET/);
    expect(() =>
      loadEnv({ ...production, JWT_SECRET: 'replace-with-at-least-32-random-characters' }),
    ).toThrow(/JWT_SECRET/);
    expect(() => loadEnv({ ...production, REVALIDATE_SECRET: 'x'.repeat(20) })).toThrow(
      /REVALIDATE_SECRET/,
    );
  });

  it('requires the revalidation secret and the API’s public https address', () => {
    expect(() => loadEnv({ ...production, REVALIDATE_SECRET: '' })).toThrow(/REVALIDATE_SECRET/);
    expect(() => loadEnv({ ...production, API_PUBLIC_URL: '' })).toThrow(/API_PUBLIC_URL/);
    expect(() => loadEnv({ ...production, API_PUBLIC_URL: 'http://api.shop.example.com' })).toThrow(
      /API_PUBLIC_URL/,
    );
    expect(() => loadEnv({ ...production, WEB_ORIGIN: 'http://shop.example.com' })).toThrow(
      /WEB_ORIGIN/,
    );
  });

  it('keeps sessions to 30 days at most', () => {
    expect(loadEnv({ ...required, JWT_EXPIRES_IN: '30d' }).JWT_EXPIRES_IN).toBe(30 * 86_400);
    expect(() => loadEnv({ ...required, JWT_EXPIRES_IN: '31d' })).toThrow(/30 days/);
    expect(() => loadEnv({ ...required, JWT_EXPIRES_IN: '1000h' })).toThrow(/30 days/);
  });
});

describe('mail settings', () => {
  it('logs emails by default', () => {
    expect(loadEnv(required)).toMatchObject({
      MAIL_DRIVER: 'console',
      SMTP_PORT: 587,
      SMTP_SECURE: false,
    });
  });

  it('needs a host and a sender for SMTP, and the login as a pair', () => {
    expect(() => loadEnv({ ...required, MAIL_DRIVER: 'smtp' })).toThrow(/SMTP_HOST and MAIL_FROM/);
    const smtp = {
      ...required,
      MAIL_DRIVER: 'smtp',
      SMTP_HOST: 'smtp.example.com',
      MAIL_FROM: 'Wildbloom <shop@example.com>',
    };
    expect(loadEnv({ ...smtp, SMTP_PORT: '465', SMTP_SECURE: 'true' })).toMatchObject({
      SMTP_PORT: 465,
      SMTP_SECURE: true,
    });
    expect(() => loadEnv({ ...smtp, SMTP_USER: 'me' })).toThrow(/SMTP_USER/);
    expect(loadEnv({ ...smtp, SMTP_USER: 'me', SMTP_PASSWORD: 'pw' }).SMTP_USER).toBe('me');
  });
});

/** An order as checkout returns it, with values a visitor typed. */
function order(changes: Partial<Order> = {}): Order {
  return {
    number: 'WB-261203-K7QX',
    createdAt: '2026-12-01T09:00:00.000Z',
    paymentStatus: 'pending',
    paymentMethod: 'cod',
    locale: 'en',
    customer: { fullName: 'Amal <b>Bennani</b>', phone: '0611112222', email: 'amal@client.test' },
    delivery: {
      date: '2026-12-03',
      slot: { id: 'afternoon', start: '12:00', end: '16:00' },
      recipient: { name: 'Sara', phone: '0633334444' },
      address: '7 avenue Pasteur, Tanger',
      giftMessage: '<script>alert(1)</script> Happy birthday!',
      anonymous: false,
    },
    lines: [
      {
        key: 'p-001|deluxe|vase',
        productId: 'p-001',
        slug: 'jardin-d-ete',
        name: { fr: 'Jardin d’Été', en: 'Summer Garden' },
        image: { src: 'https://img.test/a.jpg', alt: { fr: 'a', en: 'a' } },
        size: 'deluxe',
        showSize: true,
        unitPrice: { amount: 45000, currency: 'MAD' },
        addOns: [
          {
            id: 'vase',
            name: { fr: 'Vase en verre', en: 'Glass vase' },
            price: { amount: 12000, currency: 'MAD' },
          },
        ],
        quantity: 2,
      },
    ],
    subtotal: { amount: 114000, currency: 'MAD' },
    deliveryFee: { amount: 0, currency: 'MAD' },
    total: { amount: 114000, currency: 'MAD' },
    ...changes,
  };
}

describe('order emails', () => {
  it('tell the shop everything, in its language, with a link to the order', () => {
    const email = ownerOrderEmail(order(), {
      locale: 'fr',
      dashboardUrl: 'https://shop.example.com/admin/orders/abc',
    });
    expect(email.subject).toContain('Nouvelle commande WB-261203-K7QX');
    for (const part of [
      '2 × Jardin d’Été',
      'Taille : Deluxe',
      'Suppléments : Vase en verre',
      'Livraison : Offerte',
      'jeudi 3 décembre 2026',
      '12:00 – 16:00',
      'Sara (0633334444)',
      '7 avenue Pasteur, Tanger',
      'amal@client.test',
      'https://shop.example.com/admin/orders/abc',
    ]) {
      expect(email.text).toContain(part);
    }
    expect(email.html).toContain('href="https://shop.example.com/admin/orders/abc"');
  });

  it('confirm to the customer in the language they ordered in', () => {
    const email = customerOrderEmail(order(), {
      name: 'Wildbloom',
      email: 'bonjour@wildbloom.test',
      phone: '+212 6 00 00 00 00',
    });
    expect(email.subject).toBe('Your Wildbloom order WB-261203-K7QX');
    expect(email.text).toContain('2 × Summer Garden');
    expect(email.text).toContain('Thursday, 3 December 2026');
    expect(email.text).toContain('Cash on delivery.');
    // English punctuation: no space before the colon.
    expect(email.text).toContain('Size: Deluxe');
    expect(email.text).toMatch(/Total: MAD\s1,140/);
    expect(email.text).toContain('bonjour@wildbloom.test');
    // No dashboard link for customers.
    expect(email.text).not.toContain('/admin/');
  });

  it('escape everything a visitor typed in the HTML', () => {
    const email = customerOrderEmail(order(), {
      name: 'Wildbloom',
      email: 'bonjour@wildbloom.test',
      phone: '1',
    });
    expect(email.html).not.toContain('<script>');
    expect(email.html).not.toContain('<b>Bennani</b>');
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(escapeHtml(`"'&<>`)).toBe('&quot;&#39;&amp;&lt;&gt;');
  });

  it('format dates in each language', () => {
    expect(formatDate('2026-12-03', 'fr')).toBe('jeudi 3 décembre 2026');
    expect(formatDate('2026-12-03', 'en')).toBe('Thursday, 3 December 2026');
  });
});

describe('console mail', () => {
  const capture = () => {
    const lines: Record<string, unknown>[] = [];
    const logger = pino(
      { level: 'info' },
      { write: (line: string) => lines.push(JSON.parse(line)) },
    );
    return { logger, lines };
  };

  it('logs the whole email in development', async () => {
    const { logger, lines } = capture();
    await createConsoleMail(logger, false).send({
      to: 'a@b.test',
      subject: 'Hi',
      text: 'Body',
      html: '',
    });
    expect(lines[0]).toMatchObject({ to: 'a@b.test', subject: 'Hi', text: 'Body' });
  });

  it('keeps personal details out of production logs', async () => {
    const { logger, lines } = capture();
    await createConsoleMail(logger, true).send({
      to: 'a@b.test',
      subject: 'Hi',
      text: 'Address',
      html: '',
    });
    expect(lines[0]).toMatchObject({ to: 'a@b.test', subject: 'Hi' });
    expect(lines[0]).not.toHaveProperty('text');
  });
});

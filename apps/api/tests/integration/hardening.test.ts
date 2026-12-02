import { existsSync } from 'node:fs';
import path from 'node:path';
import type { AdminStoreSettings, ProductInput } from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { mail, type MailMessage } from '../../src/lib/mail';
import { prisma } from '../../src/lib/prisma';
import { uploadDirectory } from '../../src/lib/storage';
import { notifyNewOrder, sendOrderEmails } from '../../src/services/notification.service';
import { placeOrder } from '../../src/services/order.service';
import { testEnv } from './testEnv';

const app = createApp(env);
let ownerCookie = '';
let staffCookie = '';
let originalSettings: AdminStoreSettings;

async function login(email: string, password: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0]!.split(';')[0]!;
}

// The smallest valid PNG (1×1 pixel).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function upload(): Promise<string> {
  const response = await request(app)
    .post('/api/admin/uploads')
    .set('Cookie', staffCookie)
    .attach('file', PNG, 'photo.png');
  expect(response.status).toBe(201);
  return response.body.url as string;
}

const fileOf = (url: string) => path.join(uploadDirectory, url.split('/').pop()!);

function productInput(name: string, imageUrls: string[]): ProductInput {
  const text = (suffix: string) => ({
    name: `${name}${suffix}`,
    slug: '',
    shortDescription: 'Test.',
    description: 'Test.',
    seoTitle: '',
    seoDescription: '',
  });
  return {
    translations: { fr: text(''), en: text(' EN') },
    variants: [{ size: 'classic', price: 20000, details: { fr: '', en: '' } }],
    images: imageUrls.map((url) => ({ url, alt: { fr: 'Photo', en: 'Photo' } })),
    addOnIds: [],
    categoryIds: [],
    occasionIds: [],
    flowerTypeIds: [],
    colorIds: [],
    tags: [],
    inStock: true,
    featured: false,
    active: true,
    sortOrder: 900,
  };
}

const createdProducts: string[] = [];
async function createProduct(name: string, imageUrls: string[]): Promise<string> {
  const response = await request(app)
    .post('/api/admin/products')
    .set('Cookie', staffCookie)
    .send(productInput(name, imageUrls));
  expect(response.status).toBe(201);
  createdProducts.push(response.body.product.id);
  return response.body.product.id;
}

// Friday 9 April 2027, 10:00 in Tangier: same-day delivery still open.
const NOW = new Date('2027-04-09T10:00:00+01:00');

async function orderFor(productId: string, email?: string, phone = '+212600007777') {
  const { order } = await placeOrder(
    {
      locale: 'en',
      customer: {
        fullName: 'Client Durcissement',
        phone,
        ...(email && { email }),
      },
      delivery: {
        date: '2027-04-09',
        slotId: 'evening',
        recipientName: 'Destinataire',
        recipientPhone: '0612345678',
        address: '12 rue de la Liberté, Tanger',
        anonymous: false,
      },
      lines: [{ productId, size: 'classic', addOnIds: [], quantity: 1 }],
    },
    undefined,
    { now: NOW },
  );
  const row = await prisma.order.findUniqueOrThrow({ where: { number: order.number } });
  return { order, id: row.id };
}

beforeAll(async () => {
  ownerCookie = await login(testEnv.SEED_ADMIN_EMAIL, testEnv.SEED_ADMIN_PASSWORD);
  staffCookie = await login(testEnv.SEED_STAFF_EMAIL, testEnv.SEED_STAFF_PASSWORD);
  originalSettings = (await request(app).get('/api/admin/settings').set('Cookie', ownerCookie)).body
    .settings;
});

afterEach(() => vi.restoreAllMocks());

afterAll(async () => {
  await request(app).put('/api/admin/settings').set('Cookie', ownerCookie).send(originalSettings);
  await prisma.$disconnect();
});

describe('uploaded images are deleted once nothing uses them', () => {
  it('when a product drops a photo, and when the product is deleted', async () => {
    const [first, second] = [await upload(), await upload()];
    const id = await createProduct('Photos Nettoyées', [first]);
    expect(existsSync(fileOf(first))).toBe(true);

    const updated = await request(app)
      .put(`/api/admin/products/${id}`)
      .set('Cookie', staffCookie)
      .send(productInput('Photos Nettoyées', [second]));
    expect(updated.status).toBe(200);
    expect(existsSync(fileOf(first))).toBe(false);
    expect(existsSync(fileOf(second))).toBe(true);

    expect(
      (await request(app).delete(`/api/admin/products/${id}`).set('Cookie', staffCookie)).status,
    ).toBe(204);
    expect(existsSync(fileOf(second))).toBe(false);
  });

  it('keeps a photo that another product or a past order still shows', async () => {
    const shared = await upload();
    const ordered = await upload();
    const a = await createProduct('Partage A', [shared]);
    await createProduct('Partage B', [shared]);
    const withOrder = await createProduct('Déjà Vendu', [ordered]);
    await orderFor(withOrder);

    await request(app)
      .put(`/api/admin/products/${a}`)
      .set('Cookie', staffCookie)
      .send(productInput('Partage A', [await upload()]));
    expect(existsSync(fileOf(shared))).toBe(true);

    await request(app)
      .put(`/api/admin/products/${withOrder}`)
      .set('Cookie', staffCookie)
      .send(productInput('Déjà Vendu', [await upload()]));
    // The order's snapshot still shows it.
    expect(existsSync(fileOf(ordered))).toBe(true);
  });

  it('when a category or an add-on changes its photo or is deleted', async () => {
    const [before, after] = [await upload(), await upload()];
    const text = (name: string) => ({ name, slug: '', description: 'Test.', imageAlt: 'Photo' });
    const body = (imageUrl: string) => ({
      translations: { fr: text('Catégorie Photo'), en: text('Photo Category') },
      imageUrl,
      sortOrder: 99,
    });
    const created = await request(app)
      .post('/api/admin/categories')
      .set('Cookie', staffCookie)
      .send(body(before));
    const categoryId = created.body.item.id as string;
    await request(app)
      .put(`/api/admin/categories/${categoryId}`)
      .set('Cookie', staffCookie)
      .send(body(after));
    expect(existsSync(fileOf(before))).toBe(false);
    await request(app).delete(`/api/admin/categories/${categoryId}`).set('Cookie', staffCookie);
    expect(existsSync(fileOf(after))).toBe(false);

    const addOnImage = await upload();
    const addOn = await request(app)
      .post('/api/admin/add-ons')
      .set('Cookie', staffCookie)
      .send({
        translations: {
          fr: { name: 'Bougie', description: 'Test.', imageAlt: 'Photo' },
          en: { name: 'Candle', description: 'Test.', imageAlt: 'Photo' },
        },
        price: 5000,
        imageUrl: addOnImage,
        active: true,
        sortOrder: 99,
      });
    await request(app)
      .delete(`/api/admin/add-ons/${addOn.body.item.id}`)
      .set('Cookie', staffCookie);
    expect(existsSync(fileOf(addOnImage))).toBe(false);
  });

  it('never touches images that aren’t this server’s uploads', async () => {
    const unsplash = 'https://images.unsplash.com/photo-1533616688419-b7a585564566?w=1200';
    const id = await createProduct('Photo Externe', [unsplash]);
    const response = await request(app)
      .delete(`/api/admin/products/${id}`)
      .set('Cookie', staffCookie);
    expect(response.status).toBe(204);
  });
});

describe('order emails', () => {
  it('go to the shop (in its language, with the dashboard link) and to the customer', async () => {
    const sent: MailMessage[] = [];
    vi.spyOn(mail, 'send').mockImplementation(async (message) => {
      sent.push(message);
    });
    const productId = await createProduct('Bouquet Courriel', [
      'https://images.unsplash.com/a.jpg',
    ]);
    const { order, id } = await orderFor(productId, 'client@mail.test');
    // Checkout sends them in the background, once the order is saved.
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    const [owner, customer] = sent;
    expect(owner!.to).toBe(originalSettings.orderEmail ?? originalSettings.email);
    expect(owner!.subject).toContain(`Nouvelle commande ${order.number}`);
    expect(owner!.text).toContain(`${testEnv.WEB_ORIGIN}/admin/orders/${id}`);
    expect(customer!.to).toBe('client@mail.test');
    expect(customer!.subject).toContain(order.number);
    expect(customer!.text).toContain('thank you for your order');
  });

  it('use the order email from the settings, and skip the customer without an email', async () => {
    const saved = await request(app)
      .put('/api/admin/settings')
      .set('Cookie', ownerCookie)
      .send({ ...originalSettings, orderEmail: 'Orders@Shop.test' });
    expect(saved.body.settings.orderEmail).toBe('orders@shop.test');

    const sent: MailMessage[] = [];
    vi.spyOn(mail, 'send').mockImplementation(async (message) => {
      sent.push(message);
    });
    const productId = await createProduct('Bouquet Sans Courriel', [
      'https://images.unsplash.com/b.jpg',
    ]);
    // A new customer (customers are recognised by phone) who gave no email.
    const { order, id } = await orderFor(productId, undefined, '+212600008888');
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent.map((message) => message.to)).toEqual(['orders@shop.test']);
    // Sending again directly gives the same single email (nothing for the customer).
    sent.length = 0;
    await sendOrderEmails(order, id);
    expect(sent.map((message) => message.to)).toEqual(['orders@shop.test']);

    const cleared = await request(app)
      .put('/api/admin/settings')
      .set('Cookie', ownerCookie)
      .send({ ...originalSettings, orderEmail: '' });
    expect(cleared.body.settings.orderEmail).toBeNull();
  });

  it('never fail or hold up an order when sending fails', async () => {
    const send = vi.spyOn(mail, 'send').mockRejectedValue(new Error('SMTP down'));
    const productId = await createProduct('Bouquet Sans Réseau', [
      'https://images.unsplash.com/c.jpg',
    ]);
    // Checkout succeeds although every email fails.
    const { order, id } = await orderFor(productId, 'client@mail.test');
    expect(order.number).toMatch(/^WB-/);
    await expect(notifyNewOrder(order, id)).resolves.toBeUndefined();
    expect(send).toHaveBeenCalled();
  });
});

describe('input limits', () => {
  it('refuses ids longer than 100 characters', async () => {
    const response = await request(app)
      .get(`/api/admin/products/${'x'.repeat(101)}`)
      .set('Cookie', staffCookie);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('refuses a non-email as the order email', async () => {
    const response = await request(app)
      .put('/api/admin/settings')
      .set('Cookie', ownerCookie)
      .send({ ...originalSettings, orderEmail: 'not-an-email' });
    expect(response.status).toBe(400);
    expect(response.body.error.details.orderEmail).toContain('email');
  });
});

afterAll(async () => {
  await prisma.product.deleteMany({ where: { id: { in: createdProducts } } }).catch(() => {});
});

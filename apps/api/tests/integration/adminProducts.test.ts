import { createServer, type Server } from 'node:http';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { AdminProduct, AdminProductList, ProductInput } from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';
import { placeOrder } from '../../src/services/order.service';
import { uploadDirectory } from '../../src/lib/storage';
import { testEnv } from './testEnv';

const app = createApp(env);

let ownerCookie = '';
let staffCookie = '';

/** Revalidation requests the API sent to the (fake) storefront. */
const revalidations: { authorization?: string; body: unknown }[] = [];
let storefront: Server;

async function login(email: string, password: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0]!.split(';')[0]!;
}

// The smallest valid PNG: signature + IHDR + IDAT + IEND (1×1 pixel).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/** A complete, valid product; tests change what they need. */
function input(name: string, changes: Partial<ProductInput> = {}): ProductInput {
  return {
    translations: {
      fr: {
        name,
        slug: '',
        shortDescription: 'Un bouquet de test.',
        description: 'Description de test.',
        seoTitle: '',
        seoDescription: '',
      },
      en: {
        name: `${name} EN`,
        slug: '',
        shortDescription: 'A test bouquet.',
        description: 'Test description.',
        seoTitle: '',
        seoDescription: '',
      },
    },
    variants: [
      { size: 'classic', price: 30000, details: { fr: '', en: '' } },
      { size: 'grand', price: 52050, details: { fr: '20 tiges', en: '20 stems' } },
    ],
    images: [
      {
        url: 'http://api.wildbloom.test/uploads/test.png',
        alt: { fr: 'Bouquet de test', en: 'Test bouquet' },
      },
    ],
    addOnIds: ['vase'],
    categoryIds: ['bouquets'],
    occasionIds: ['anniversaire'],
    flowerTypeIds: ['roses'],
    colorIds: ['rose'],
    tags: ['new'],
    inStock: true,
    featured: false,
    active: true,
    sortOrder: 500,
    ...changes,
  };
}

const create = (body: unknown, cookie = staffCookie) =>
  request(app).post('/api/admin/products').set('Cookie', cookie).send(body);

const created: string[] = [];
async function createOk(name: string, changes: Partial<ProductInput> = {}): Promise<AdminProduct> {
  const response = await create(input(name, changes));
  expect(response.status).toBe(201);
  created.push(response.body.product.id);
  return response.body.product as AdminProduct;
}

beforeAll(async () => {
  storefront = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      revalidations.push({ authorization: req.headers.authorization, body: JSON.parse(body) });
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"revalidated":true}');
    });
  });
  await new Promise<void>((resolve) => storefront.listen(4599, '127.0.0.1', resolve));
  ownerCookie = await login(testEnv.SEED_ADMIN_EMAIL, testEnv.SEED_ADMIN_PASSWORD);
  staffCookie = await login(testEnv.SEED_STAFF_EMAIL, testEnv.SEED_STAFF_PASSWORD);
});

beforeEach(() => {
  revalidations.length = 0;
});

afterAll(async () => {
  await prisma.product.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
  await new Promise((resolve) => storefront.close(resolve));
});

describe('admin products: access', () => {
  it('refuses signed-out requests', async () => {
    expect((await request(app).get('/api/admin/products')).status).toBe(401);
    expect((await request(app).post('/api/admin/products').send(input('X'))).status).toBe(401);
    expect(
      (await request(app).patch('/api/admin/products/p-001').send({ inStock: false })).status,
    ).toBe(401);
    expect((await request(app).delete('/api/admin/products/p-001')).status).toBe(401);
    expect(
      (await request(app).post('/api/admin/uploads').attach('file', PNG, 'a.png')).status,
    ).toBe(401);
  });

  it('lets STAFF and OWNER manage products', async () => {
    const asOwner = await request(app).get('/api/admin/products').set('Cookie', ownerCookie);
    const asStaff = await request(app).get('/api/admin/products').set('Cookie', staffCookie);
    expect(asOwner.status).toBe(200);
    expect(asStaff.status).toBe(200);
    expect(asStaff.headers['cache-control']).toContain('no-store');
  });
});

describe('admin products: list', () => {
  const list = (query: Record<string, string>) =>
    request(app).get('/api/admin/products').query(query).set('Cookie', staffCookie);

  it('pages the seeded catalogue with price ranges and the main image', async () => {
    const response = await list({ pageSize: '5' });
    expect(response.status).toBe(200);
    const body = response.body as AdminProductList;
    expect(body.items).toHaveLength(5);
    expect(body.total).toBeGreaterThanOrEqual(20);
    const first = body.items[0]!;
    expect(first.minPrice.amount).toBeLessThanOrEqual(first.maxPrice.amount);
    expect(first.imageUrl).toMatch(/^https:\/\//);
  });

  it('searches names in either language and by id', async () => {
    const french = (await list({ q: 'jardin' })).body as AdminProductList;
    const english = (await list({ q: 'summer garden' })).body as AdminProductList;
    const byId = (await list({ q: 'p-001' })).body as AdminProductList;
    expect(french.items.map((item) => item.id)).toContain('p-001');
    expect(english.items.map((item) => item.id)).toContain('p-001');
    expect(byId.items.map((item) => item.id)).toEqual(['p-001']);
  });

  it('filters by category, stock and archive status, and sorts by price', async () => {
    const roses = (await list({ category: 'roses', pageSize: '100' })).body as AdminProductList;
    expect(roses.total).toBeGreaterThan(0);
    const inRoses = await prisma.productCategory.count({ where: { categoryId: 'roses' } });
    expect(roses.total).toBe(inRoses);

    const archived = await createOk('Liste Archivé', { active: false, inStock: false });
    const archivedList = (await list({ status: 'archived' })).body as AdminProductList;
    expect(archivedList.items.map((item) => item.id)).toContain(archived.id);
    const activeList = (await list({ status: 'active', pageSize: '100' })).body as AdminProductList;
    expect(activeList.items.map((item) => item.id)).not.toContain(archived.id);
    const outList = (await list({ stock: 'out', pageSize: '100' })).body as AdminProductList;
    expect(outList.items.every((item) => !item.inStock)).toBe(true);

    const byPrice = (await list({ sort: 'price', dir: 'desc', pageSize: '100' }))
      .body as AdminProductList;
    const lowest = byPrice.items.map((item) => item.minPrice.amount);
    expect(lowest).toEqual([...lowest].sort((a, b) => b - a));
  });

  it('rejects an invalid query', async () => {
    const response = await list({ pageSize: '500' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('admin products: create, read, update', () => {
  it('creates a product with translations, sizes, images and links, and revalidates the shop', async () => {
    const product = await createOk('Brise Intégration');
    expect(product.translations.fr.slug).toBe('brise-integration');
    expect(product.translations.en.slug).toBe('brise-integration-en');
    expect(product.variants.map((variant) => [variant.size, variant.price])).toEqual([
      ['classic', 30000],
      ['grand', 52050],
    ]);
    expect(product.variants[1]!.details).toEqual({ fr: '20 tiges', en: '20 stems' });
    expect(product.images[0]!.alt).toEqual({ fr: 'Bouquet de test', en: 'Test bouquet' });
    expect(product).toMatchObject({
      addOnIds: ['vase'],
      categoryIds: ['bouquets'],
      occasionIds: ['anniversaire'],
      flowerTypeIds: ['roses'],
      colorIds: ['rose'],
      tags: ['new'],
      currency: 'MAD',
      hasOrders: false,
    });

    expect(revalidations).toEqual([
      { authorization: 'Bearer integration-revalidate-secret', body: { tags: ['products'] } },
    ]);

    // The shop sees it in both languages, with the lowest price as its base.
    const fr = await request(app).get('/api/products/brise-integration').query({ locale: 'fr' });
    expect(fr.status).toBe(200);
    expect(fr.body.product.name).toEqual({ fr: 'Brise Intégration', en: 'Brise Intégration EN' });
    expect(fr.body.product.price).toEqual({ amount: 30000, currency: 'MAD' });
    const en = await request(app).get('/api/products/brise-integration-en').query({ locale: 'en' });
    expect(en.status).toBe(200);
    const bothSlugs = { fr: 'brise-integration', en: 'brise-integration-en' };
    expect(en.body.product.slugs).toEqual(bothSlugs);

    // The other language's slug still finds it (language switcher, shared links),
    // with its slugs so the storefront can redirect.
    const crossed = await request(app)
      .get('/api/products/brise-integration')
      .query({ locale: 'en' });
    expect(crossed.status).toBe(200);
    expect(crossed.body.product).toMatchObject({ slug: 'brise-integration-en', slugs: bothSlugs });

    // Lists carry every slug too, so cards link to the right language.
    const list = await request(app).get('/api/products').query({ ids: product.id, locale: 'en' });
    expect(list.body.items[0].slugs).toEqual(bothSlugs);

    const read = await request(app)
      .get(`/api/admin/products/${product.id}`)
      .set('Cookie', staffCookie);
    expect(read.status).toBe(200);
    expect(read.body.product).toEqual(product);
  });

  it('adds a number to an automatic slug already in use', async () => {
    const first = await createOk('Slug Partagé');
    const second = await createOk('Slug Partagé');
    expect(first.translations.fr.slug).toBe('slug-partage');
    expect(second.translations.fr.slug).toBe('slug-partage-2');
  });

  it('refuses a typed slug that another product uses', async () => {
    const base = input('Slug Choisi');
    base.translations.fr.slug = 'jardin-d-ete';
    const response = await create(base);
    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'SLUG_TAKEN',
      details: { locale: 'fr', slug: 'jardin-d-ete' },
    });
  });

  it('refuses unknown categories, add-ons or other links', async () => {
    const response = await create(input('Lien Inconnu', { categoryIds: ['bouquets', 'nope'] }));
    expect(response.status).toBe(422);
    expect(response.body.error).toMatchObject({
      code: 'UNKNOWN_REFERENCE',
      details: { field: 'categoryIds', ids: ['nope'] },
    });
  });

  it('validates the body with translatable messages', async () => {
    const response = await create({
      ...input('Invalide'),
      variants: [],
      images: [],
      translations: { fr: { ...input('x').translations.fr, name: '', slug: 'Pas Valide' } },
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    const details = response.body.error.details as Record<string, string[]>;
    expect(details.variants).toContain('variantRequired');
    expect(details.images).toContain('imageRequired');
    expect(details['translations.fr.name']).toContain('required');
    expect(details['translations.fr.slug']).toContain('slug');
    expect(details['translations.en']).toBeDefined();
  });

  it('refuses duplicate sizes and prices that are not positive integers', async () => {
    const duplicate = await create(
      input('Doublon', {
        variants: [
          { size: 'classic', price: 100, details: { fr: '', en: '' } },
          { size: 'classic', price: 200, details: { fr: '', en: '' } },
        ],
      }),
    );
    expect(duplicate.status).toBe(400);
    const zero = await create(
      input('Zéro', { variants: [{ size: 'classic', price: 0, details: { fr: '', en: '' } }] }),
    );
    expect(zero.status).toBe(400);
    expect(zero.body.error.details['variants.0.price']).toContain('pricePositive');
  });

  it('replaces sizes, images and links on update, keeping the slug', async () => {
    const product = await createOk('Mise À Jour');
    revalidations.length = 0;
    const updated = input('Mise À Jour Renommée', {
      variants: [{ size: 'deluxe', price: 61000, details: { fr: '', en: '' } }],
      images: [
        { url: 'http://api.wildbloom.test/uploads/b.png', alt: { fr: 'B', en: 'B' } },
        { url: 'http://api.wildbloom.test/uploads/a.png', alt: { fr: 'A', en: 'A' } },
      ],
      addOnIds: [],
      categoryIds: ['roses', 'bouquets'],
      tags: [],
    });
    updated.translations.fr.slug = product.translations.fr.slug;
    updated.translations.en.slug = product.translations.en.slug;

    const response = await request(app)
      .put(`/api/admin/products/${product.id}`)
      .set('Cookie', staffCookie)
      .send(updated);
    expect(response.status).toBe(200);
    const saved = response.body.product as AdminProduct;
    expect(saved.translations.fr.name).toBe('Mise À Jour Renommée');
    expect(saved.translations.fr.slug).toBe('mise-a-jour');
    expect(saved.variants.map((variant) => variant.size)).toEqual(['deluxe']);
    expect(saved.images.map((image) => image.url)).toEqual([
      'http://api.wildbloom.test/uploads/b.png',
      'http://api.wildbloom.test/uploads/a.png',
    ]);
    expect(saved.addOnIds).toEqual([]);
    expect([...saved.categoryIds].sort()).toEqual(['bouquets', 'roses']);
    expect(revalidations).toHaveLength(1);

    // The shop shows the new price.
    const shop = await request(app).get('/api/products/mise-a-jour').query({ locale: 'fr' });
    expect(shop.body.product.price.amount).toBe(61000);
  });

  it('answers 404 for an unknown product', async () => {
    const get = await request(app).get('/api/admin/products/nope').set('Cookie', staffCookie);
    const put = await request(app)
      .put('/api/admin/products/nope')
      .set('Cookie', staffCookie)
      .send(input('Inconnu'));
    const patch = await request(app)
      .patch('/api/admin/products/nope')
      .set('Cookie', staffCookie)
      .send({ inStock: false });
    for (const response of [get, put, patch]) {
      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    }
  });
});

describe('admin products: quick toggles, archive and delete', () => {
  it('toggles stock and featured, and the shop follows', async () => {
    const product = await createOk('Bascule');
    revalidations.length = 0;
    const patch = (body: unknown) =>
      request(app).patch(`/api/admin/products/${product.id}`).set('Cookie', staffCookie).send(body);

    const out = await patch({ inStock: false, featured: true });
    expect(out.status).toBe(200);
    expect(out.body.product).toMatchObject({ inStock: false, featured: true });
    expect(revalidations).toHaveLength(1);

    const shop = await request(app).get('/api/products/bascule').query({ locale: 'fr' });
    expect(shop.body.product.inStock).toBe(false);
    const inStockOnly = await request(app)
      .get('/api/products')
      .query({ locale: 'fr', inStock: '1', ids: product.id });
    expect(inStockOnly.body.items).toEqual([]);

    expect((await patch({})).status).toBe(400);
    expect((await patch({ inStock: 'no' })).status).toBe(400);
  });

  it('archives a product that has orders instead of deleting it; orders keep their snapshot', async () => {
    const ordered = await createOk('Déjà Commandé');
    const { order } = await placeOrder(
      {
        locale: 'fr',
        customer: { fullName: 'Client Archive', phone: '+212600009999' },
        delivery: {
          date: '2026-11-16',
          slotId: 'afternoon',
          recipientName: 'Destinataire Archive',
          recipientPhone: '0612345678',
          address: '12 rue de la Liberté, Tanger',
          anonymous: false,
        },
        lines: [{ productId: ordered.id, size: 'classic', addOnIds: [], quantity: 1 }],
      },
      undefined,
      // Monday 16 November 2026, 10:00 in Tangier: same-day delivery is still open.
      { now: new Date('2026-11-16T10:00:00+01:00') },
    );
    const productId = ordered.id;

    const refused = await request(app)
      .delete(`/api/admin/products/${productId}`)
      .set('Cookie', ownerCookie);
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('PRODUCT_HAS_ORDERS');

    const read = await request(app)
      .get(`/api/admin/products/${productId}`)
      .set('Cookie', staffCookie);
    expect(read.body.product.hasOrders).toBe(true);
    const slug = read.body.product.translations.fr.slug as string;

    const archive = await request(app)
      .patch(`/api/admin/products/${productId}`)
      .set('Cookie', staffCookie)
      .send({ active: false });
    expect(archive.status).toBe(200);
    try {
      expect((await request(app).get(`/api/products/${slug}`).query({ locale: 'fr' })).status).toBe(
        404,
      );
      const item = await prisma.orderItem.findFirstOrThrow({
        where: { order: { number: order.number } },
      });
      expect(item).toMatchObject({ productId, productName: 'Déjà Commandé' });
    } finally {
      await request(app)
        .patch(`/api/admin/products/${productId}`)
        .set('Cookie', staffCookie)
        .send({ active: true });
    }
    expect((await request(app).get(`/api/products/${slug}`).query({ locale: 'fr' })).status).toBe(
      200,
    );
  });

  it('deletes a product that was never ordered', async () => {
    const product = await createOk('À Supprimer');
    revalidations.length = 0;
    const response = await request(app)
      .delete(`/api/admin/products/${product.id}`)
      .set('Cookie', staffCookie);
    expect(response.status).toBe(204);
    expect(await prisma.product.findUnique({ where: { id: product.id } })).toBeNull();
    expect(revalidations).toHaveLength(1);
    expect(
      (await request(app).delete(`/api/admin/products/${product.id}`).set('Cookie', staffCookie))
        .status,
    ).toBe(404);
  });
});

describe('admin uploads', () => {
  const upload = () => request(app).post('/api/admin/uploads').set('Cookie', staffCookie);

  it('stores an image under a random name and serves it', async () => {
    const response = await upload().attach('file', PNG, { filename: '../../evil name.png' });
    expect(response.status).toBe(201);
    const url = response.body.url as string;
    expect(url).toMatch(/^http:\/\/api\.wildbloom\.test\/uploads\/[0-9a-f-]{36}\.png$/);
    const name = url.split('/').pop()!;
    expect(existsSync(path.join(uploadDirectory, name))).toBe(true);

    const served = await request(app).get(`/uploads/${name}`);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/png');
    expect(served.headers['cross-origin-resource-policy']).toBe('cross-origin');
  });

  it('recognises images by their content, not their name', async () => {
    const fake = await upload().attach('file', Buffer.from('<svg onload="alert(1)"/>'), {
      filename: 'photo.png',
      contentType: 'image/png',
    });
    expect(fake.status).toBe(415);
    expect(fake.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');
  });

  it('refuses a missing file, a file too large and extra files', async () => {
    const missing = await upload().field('note', 'x');
    expect(missing.status).toBe(400);

    const empty = await upload().send();
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe('FILE_REQUIRED');

    // UPLOAD_MAX_MB is 1 in the tests.
    const big = Buffer.concat([PNG, Buffer.alloc(1024 * 1024 + 1)]);
    const tooLarge = await upload().attach('file', big, 'big.png');
    expect(tooLarge.status).toBe(413);
    expect(tooLarge.body.error).toMatchObject({ code: 'FILE_TOO_LARGE', details: { maxMb: 1 } });

    const two = await upload().attach('file', PNG, 'a.png').attach('file', PNG, 'b.png');
    expect(two.status).toBe(400);
    expect(two.body.error.code).toBe('INVALID_UPLOAD');
  });
});

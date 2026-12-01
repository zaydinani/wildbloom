import type { AdminAddOn, AdminTaxonomyItem, TaxonomyInput } from '@wildbloom/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';
import { testEnv } from './testEnv';

const app = createApp(env);
let staffCookie = '';

async function login(email: string, password: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return ([] as string[]).concat(response.headers['set-cookie'] ?? [])[0]!.split(';')[0]!;
}

const IMAGE = 'http://api.wildbloom.test/uploads/catalog.png';

function taxonomy(name: string, changes: Partial<TaxonomyInput> = {}): TaxonomyInput {
  const text = (suffix: string) => ({
    name: `${name}${suffix}`,
    slug: '',
    description: `Description ${name}${suffix}`,
    imageAlt: `Photo ${name}${suffix}`,
  });
  return {
    translations: { fr: text(''), en: text(' EN') },
    imageUrl: IMAGE,
    sortOrder: 90,
    ...changes,
  };
}

const addOn = (name: string, price = 4500) => ({
  translations: {
    fr: { name, description: `Description ${name}`, imageAlt: `Photo ${name}` },
    en: { name: `${name} EN`, description: `Description ${name} EN`, imageAlt: `Photo ${name} EN` },
  },
  price,
  imageUrl: IMAGE,
  active: true,
  sortOrder: 90,
});

const as = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string) =>
  request(app)[method](path).set('Cookie', staffCookie);

beforeAll(async () => {
  staffCookie = await login(testEnv.SEED_STAFF_EMAIL, testEnv.SEED_STAFF_PASSWORD);
});

afterAll(async () => {
  await prisma.category.deleteMany({ where: { imageUrl: IMAGE } });
  await prisma.occasion.deleteMany({ where: { imageUrl: IMAGE } });
  await prisma.addOn.deleteMany({ where: { imageUrl: IMAGE } });
  await prisma.$disconnect();
});

describe('categories and occasions', () => {
  it('refuse signed-out requests', async () => {
    for (const path of ['/api/admin/categories', '/api/admin/occasions', '/api/admin/add-ons']) {
      expect((await request(app).get(path)).status).toBe(401);
    }
    expect((await request(app).post('/api/admin/categories').send(taxonomy('X'))).status).toBe(401);
  });

  it('list the seeded ones in display order, with how many products use each', async () => {
    const response = await as('get', '/api/admin/categories');
    expect(response.status).toBe(200);
    const items = response.body.items as AdminTaxonomyItem[];
    expect(items.map((item) => item.id).slice(0, 2)).toEqual(['bouquets', 'roses']);
    const roses = items.find((item) => item.id === 'roses')!;
    expect(roses.productCount).toBe(
      await prisma.productCategory.count({ where: { categoryId: 'roses' } }),
    );
    expect(roses.translations.en.name).toBe('Roses');
  });

  for (const kind of ['categories', 'occasions'] as const) {
    it(`create, read, update and delete ${kind}, with slugs made from the name`, async () => {
      const created = await as('post', `/api/admin/${kind}`).send(taxonomy(`Été Test ${kind}`));
      expect(created.status).toBe(201);
      const item = created.body.item as AdminTaxonomyItem;
      expect(item.translations.fr.slug).toBe(`ete-test-${kind}`);
      expect(item.translations.en.slug).toBe(`ete-test-${kind}-en`);
      expect(item.productCount).toBe(0);

      // The same name again gets a free slug.
      const twin = await as('post', `/api/admin/${kind}`).send(taxonomy(`Été Test ${kind}`));
      expect(twin.body.item.translations.fr.slug).toBe(`ete-test-${kind}-2`);

      const update = taxonomy(`Renommé ${kind}`, { sortOrder: 95 });
      update.translations.fr.slug = item.translations.fr.slug;
      const updated = await as('put', `/api/admin/${kind}/${item.id}`).send(update);
      expect(updated.status).toBe(200);
      expect(updated.body.item).toMatchObject({
        sortOrder: 95,
        translations: { fr: { name: `Renommé ${kind}`, slug: `ete-test-${kind}` } },
      });

      // The public endpoint shows it.
      const publicList = await request(app).get(`/api/${kind}`).query({ locale: 'fr' });
      expect(publicList.body.items.map((entry: { id: string }) => entry.id)).toContain(item.id);

      expect((await as('delete', `/api/admin/${kind}/${item.id}`)).status).toBe(204);
      expect((await as('get', `/api/admin/${kind}/${item.id}`)).status).toBe(404);
      await as('delete', `/api/admin/${kind}/${twin.body.item.id}`);
    });
  }

  it('refuse a typed slug another one uses, and invalid input', async () => {
    const body = taxonomy('Doublon');
    body.translations.fr.slug = 'roses';
    const taken = await as('post', '/api/admin/categories').send(body);
    expect(taken.status).toBe(409);
    expect(taken.body.error).toMatchObject({
      code: 'SLUG_TAKEN',
      details: { locale: 'fr', slug: 'roses' },
    });

    const invalid = await as('post', '/api/admin/categories').send({
      ...taxonomy('Invalide'),
      imageUrl: 'not a url',
      sortOrder: -1,
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.details.imageUrl).toContain('url');
    expect(invalid.body.error.details.sortOrder).toContain('sortOrder');
  });

  it('refuse to delete one still used by products, and say how many', async () => {
    const response = await as('delete', '/api/admin/categories/roses');
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('IN_USE');
    expect(response.body.error.details.productCount).toBeGreaterThan(0);
    expect(await prisma.category.findUnique({ where: { id: 'roses' } })).not.toBeNull();
    expect(await prisma.productCategory.count({ where: { categoryId: 'roses' } })).toBeGreaterThan(
      0,
    );
  });

  it('answer 404 for unknown ids', async () => {
    expect((await as('get', '/api/admin/occasions/nope')).body.error.code).toBe(
      'OCCASION_NOT_FOUND',
    );
    expect((await as('put', '/api/admin/categories/nope').send(taxonomy('X'))).status).toBe(404);
    expect((await as('delete', '/api/admin/categories/nope')).status).toBe(404);
  });
});

describe('add-ons', () => {
  it('create, update, switch off and delete an add-on; the shop follows', async () => {
    const created = await as('post', '/api/admin/add-ons').send(addOn('Bougie Test'));
    expect(created.status).toBe(201);
    const item = created.body.item as AdminAddOn;
    expect(item).toMatchObject({ price: 4500, currency: 'MAD', active: true, productCount: 0 });

    const updated = await as('put', `/api/admin/add-ons/${item.id}`).send(
      addOn('Bougie Test', 5050),
    );
    expect(updated.body.item.price).toBe(5050);

    const off = await as('patch', `/api/admin/add-ons/${item.id}`).send({ active: false });
    expect(off.body.item.active).toBe(false);
    const shop = await request(app).get('/api/add-ons').query({ locale: 'fr' });
    expect(shop.body.items.map((entry: { id: string }) => entry.id)).not.toContain(item.id);

    expect((await as('delete', `/api/admin/add-ons/${item.id}`)).status).toBe(204);
    expect((await as('get', `/api/admin/add-ons/${item.id}`)).body.error.code).toBe(
      'ADD_ON_NOT_FOUND',
    );
  });

  it('refuse to delete an add-on products offer, and invalid prices', async () => {
    const refused = await as('delete', '/api/admin/add-ons/vase');
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('IN_USE');

    const zero = await as('post', '/api/admin/add-ons').send(addOn('Gratuit', 0));
    expect(zero.status).toBe(400);
    expect(zero.body.error.details.price).toContain('pricePositive');
    expect((await as('patch', '/api/admin/add-ons/vase').send({ active: 'yes' })).status).toBe(400);
  });
});

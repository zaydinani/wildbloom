import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { siteConfig } from '@/config/site.config';
import { minorUnits } from '@/config/money';
import { getProducts } from '@/lib/data/products';
import {
  getAddOns,
  getCategories,
  getColors,
  getFlowerTypes,
  getOccasions,
} from '@/lib/data/taxonomy';
import type { ProductQuery } from '@/lib/data/types';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';

const app = createApp(env);

afterAll(() => prisma.$disconnect());

/**
 * A product as the storefront would receive it over HTTP: JSON drops undefined
 * fields, and link ids are compared as sets (the database keeps no order for
 * them; the storefront only checks membership).
 */
function asReceived<T>(value: T): T {
  return JSON.parse(JSON.stringify(value), (key, field) =>
    key.endsWith('Ids') && Array.isArray(field) && key !== 'addOnIds' ? [...field].sort() : field,
  );
}

/*
 * Parity: for the same filters, the API must return exactly what the storefront
 * computes from its mock data today (same products, same order, same shape), so
 * switching the data source later changes nothing on screen.
 */
describe('GET /api/products matches the storefront mock data', () => {
  const cases: { name: string; query: Record<string, string>; mock: ProductQuery }[] = [
    { name: 'everything, featured first', query: {}, mock: {} },
    { name: 'a category', query: { category: 'roses' }, mock: { category: 'roses' } },
    {
      name: 'an occasion',
      query: { occasion: 'anniversaire' },
      mock: { occasion: 'anniversaire' },
    },
    {
      name: 'flower types (any of)',
      query: { flowerTypes: 'roses,tulipes' },
      mock: { flowerTypes: ['roses', 'tulipes'] },
    },
    {
      name: 'colours (any of)',
      query: { colors: 'blanc,jaune' },
      mock: { colors: ['blanc', 'jaune'] },
    },
    {
      name: 'a price range',
      query: { minPrice: '30000', maxPrice: '50000' },
      mock: { minPrice: minorUnits(30000), maxPrice: minorUnits(50000) },
    },
    { name: 'in stock only', query: { inStock: '1' }, mock: { inStockOnly: true } },
    { name: 'newest', query: { sort: 'newest' }, mock: { sort: 'newest' } },
    { name: 'price ascending', query: { sort: 'price-asc' }, mock: { sort: 'price-asc' } },
    { name: 'price descending', query: { sort: 'price-desc' }, mock: { sort: 'price-desc' } },
    { name: 'the shop’s own order', query: { sort: 'manual' }, mock: { sort: 'manual' } },
    {
      name: 'featured only, in the shop’s order',
      query: { featured: '1', sort: 'manual', limit: '4' },
      mock: { featured: true, sort: 'manual', limit: 4 },
    },
    {
      name: 'filters combined, second page',
      query: { occasion: 'anniversaire', sort: 'price-asc', limit: '3', offset: '3' },
      mock: { occasion: 'anniversaire', sort: 'price-asc', limit: 3, offset: 3 },
    },
  ];

  for (const { name, query, mock } of cases) {
    it(name, async () => {
      const response = await request(app).get('/api/products').query(query);
      expect(response.status).toBe(200);
      expect(asReceived(response.body)).toEqual(asReceived(await getProducts(mock)));
    });
  }

  it('filters featured products', async () => {
    const response = await request(app).get('/api/products').query({ featured: 'true' });
    const all = await getProducts({});
    expect(response.body.items.map((p: { id: string }) => p.id)).toEqual(
      all.items.filter((product) => product.featured).map((product) => product.id),
    );
  });

  it('returns only the requested ids', async () => {
    const response = await request(app).get('/api/products').query({ ids: 'p-003,p-001,nope' });
    expect(response.body.items.map((p: { id: string }) => p.id).sort()).toEqual(['p-001', 'p-003']);
  });

  it('is cacheable', async () => {
    const response = await request(app).get('/api/products');
    expect(response.headers['cache-control']).toMatch(/^public, max-age=60/);
  });

  it('rejects invalid filters with 400', async () => {
    for (const query of [
      { sort: 'cheapest' },
      { limit: '0' },
      { minPrice: '-1' },
      { locale: 'de' },
    ]) {
      const response = await request(app).get('/api/products').query(query);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }
  });
});

describe('GET /api/products/:slug', () => {
  it('returns the product with its add-ons, categories, occasions and slugs, in French', async () => {
    const response = await request(app).get('/api/products/jardin-d-ete').query({ locale: 'fr' });
    expect(response.status).toBe(200);
    const [mock] = (await getProducts({})).items.filter((product) => product.id === 'p-001');
    expect(asReceived(response.body.product)).toEqual(asReceived(mock));
    expect(response.body.slugs).toEqual({ fr: 'jardin-d-ete', en: 'jardin-d-ete' });
    expect(response.body.addOns.map((addOn: { id: string }) => addOn.id)).toEqual(mock!.addOnIds);
    expect(response.body.categories.map((c: { id: string }) => c.id)).toEqual(['bouquets']);
    expect(response.body.occasions.map((o: { id: string }) => o.id)).toEqual([
      'anniversaire',
      'merci',
    ]);
  });

  it('finds the product by its English slug, and the switcher gets the French one', async () => {
    // Give the product a different English slug, as a shop with translated URLs would.
    await prisma.productTranslation.update({
      where: { productId_locale: { productId: 'p-001', locale: 'en' } },
      data: { slug: 'summer-garden' },
    });
    try {
      const en = await request(app).get('/api/products/summer-garden').query({ locale: 'en' });
      expect(en.status).toBe(200);
      expect(en.body.product.id).toBe('p-001');
      expect(en.body.product.slug).toBe('summer-garden');
      expect(en.body.slugs).toEqual({ fr: 'jardin-d-ete', en: 'summer-garden' });
      // The other language's slug still finds it (shared link, language switcher),
      // with this language's slug so the storefront redirects to it.
      const wrongLocale = await request(app)
        .get('/api/products/summer-garden')
        .query({ locale: 'fr' });
      expect(wrongLocale.status).toBe(200);
      expect(wrongLocale.body.product).toMatchObject({
        id: 'p-001',
        slug: 'jardin-d-ete',
        slugs: { fr: 'jardin-d-ete', en: 'summer-garden' },
      });
    } finally {
      await prisma.productTranslation.update({
        where: { productId_locale: { productId: 'p-001', locale: 'en' } },
        data: { slug: 'jardin-d-ete' },
      });
    }
  });

  it('answers 404 for an unknown slug', async () => {
    const response = await request(app).get('/api/products/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
  });
});

describe('inactive data stays hidden', () => {
  it('hides an inactive product from the list and its page', async () => {
    await prisma.product.update({ where: { id: 'p-001' }, data: { active: false } });
    try {
      const list = await request(app).get('/api/products');
      expect(list.body.total).toBe(19);
      expect(list.body.items.map((p: { id: string }) => p.id)).not.toContain('p-001');
      const page = await request(app).get('/api/products/jardin-d-ete');
      expect(page.status).toBe(404);
    } finally {
      await prisma.product.update({ where: { id: 'p-001' }, data: { active: true } });
    }
  });

  it('drops an inactive add-on from the add-on list and from products', async () => {
    await prisma.addOn.update({ where: { id: 'ballon' }, data: { active: false } });
    try {
      const addOns = await request(app).get('/api/add-ons');
      expect(addOns.body.items.map((a: { id: string }) => a.id)).toEqual([
        'vase',
        'chocolats',
        'carte',
      ]);
      const page = await request(app).get('/api/products/jardin-d-ete');
      expect(page.body.product.addOnIds).not.toContain('ballon');
    } finally {
      await prisma.addOn.update({ where: { id: 'ballon' }, data: { active: true } });
    }
  });
});

describe('taxonomy and add-ons match the storefront', () => {
  it.each([
    ['/api/categories', getCategories],
    ['/api/occasions', getOccasions],
    ['/api/add-ons', getAddOns],
    ['/api/flower-types', getFlowerTypes],
    ['/api/colors', getColors],
  ] as const)('%s', async (path, mock) => {
    const response = await request(app).get(path).query({ locale: 'en' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: await mock() });
  });
});

describe('GET /api/settings', () => {
  it('returns the public settings, as configured in the storefront', async () => {
    const response = await request(app).get('/api/settings');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      shopName: siteConfig.name,
      currency: siteConfig.currency.code,
      timeZone: 'Africa/Casablanca',
      contact: siteConfig.contact,
      address: {
        streetAddress: siteConfig.location.streetAddress,
        postalCode: siteConfig.location.postalCode,
        city: siteConfig.location.city,
      },
      localPhonePattern: siteConfig.location.localPhonePattern,
      hours: siteConfig.hours,
      delivery: siteConfig.delivery,
    });
  });
});

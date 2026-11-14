import { describe, expect, it } from 'vitest';
import { minorUnits } from '@/config/money';
import { shopConfig } from '@/config/shop.config';
import {
  countActiveFilters,
  parseShopParams,
  toProductQuery,
  toShopHref,
} from '@/features/products/shopParams';
import {
  getAddOnsByIds,
  getPriceRange,
  getProductBySlug,
  getProducts,
  getProductsByIds,
  getRelatedProducts,
} from '@/lib/data';
import { products } from '@/lib/data/catalogue';
import { shopMoneySchema } from '@/lib/data/schemas';
import { localizedSchema, moneySchema, productSchema } from '@wildbloom/shared';
import { formatTimeOfDay } from '@/lib/format/time';
import { getDefaultVariant, getProductBadges, hasSizeChoice } from '@/lib/product';
import { whatsappUrl } from '@/lib/whatsapp';

describe('mock data', () => {
  it('passes validation when it loads', () => {
    // Importing the catalogue runs every schema and cross-reference check.
    expect(products.length).toBeGreaterThan(0);
  });

  it('lists every product at its cheapest size', () => {
    for (const product of products) {
      const prices = product.variants.map((variant) => variant.price.amount);
      expect(product.price.amount).toBe(Math.min(...prices));
    }
  });
});

describe('data schemas', () => {
  const [product] = products;

  it('accepts real products', () => {
    expect(productSchema.safeParse(product).success).toBe(true);
  });

  it('rejects a product without sizes or images', () => {
    expect(productSchema.safeParse({ ...product, variants: [] }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, images: [] }).success).toBe(false);
  });

  it('rejects slugs that would break URLs', () => {
    expect(productSchema.safeParse({ ...product, slug: 'Mon Bouquet' }).success).toBe(false);
  });

  it('requires every language', () => {
    expect(localizedSchema.safeParse({ fr: 'Bonjour', en: 'Hello' }).success).toBe(true);
    expect(localizedSchema.safeParse({ fr: 'Bonjour' }).success).toBe(false);
    expect(localizedSchema.safeParse({ fr: 'Bonjour', en: '' }).success).toBe(false);
  });

  it('only accepts whole, positive amounts in the shop currency', () => {
    expect(moneySchema.safeParse(minorUnits(100)).success).toBe(true);
    expect(moneySchema.safeParse(minorUnits(10.5)).success).toBe(false);
    expect(moneySchema.safeParse(minorUnits(-1)).success).toBe(false);
    expect(moneySchema.safeParse({ amount: 100, currency: 'EUR' }).success).toBe(true);
    expect(shopMoneySchema.safeParse({ amount: 100, currency: 'EUR' }).success).toBe(false);
    expect(moneySchema.safeParse(100).success).toBe(false);
  });
});

describe('product queries', () => {
  it('sorts by price both ways', async () => {
    const amounts = async (sort: 'price-asc' | 'price-desc') =>
      (await getProducts({ sort })).items.map((product) => product.price.amount);
    const ascending = await amounts('price-asc');
    expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
    expect(await amounts('price-desc')).toEqual([...ascending].reverse());
  });

  it('filters by price, both ends included', async () => {
    const minPrice = minorUnits(30000);
    const maxPrice = minorUnits(50000);
    const { items } = await getProducts({ minPrice, maxPrice });
    expect(items.length).toBeGreaterThan(0);
    for (const { price } of items) {
      expect(price.amount).toBeGreaterThanOrEqual(30000);
      expect(price.amount).toBeLessThanOrEqual(50000);
    }
    const onEdge = products.filter((product) => product.price.amount === 30000);
    expect(items).toEqual(expect.arrayContaining(onEdge));
  });

  it('filters by occasion, stock and several flowers', async () => {
    const occasion = products[0]!.occasionIds[0]!;
    const byOccasion = await getProducts({ occasion });
    expect(byOccasion.items.every((product) => product.occasionIds.includes(occasion))).toBe(true);

    const inStock = await getProducts({ inStockOnly: true });
    expect(inStock.items.every((product) => product.inStock)).toBe(true);

    const flowers = ['roses', 'tulipes'];
    const byFlower = await getProducts({ flowerTypes: flowers });
    for (const product of byFlower.items) {
      expect(product.flowerTypeIds.some((id) => flowers.includes(id))).toBe(true);
    }
  });

  it('paginates while reporting the full total', async () => {
    const { items, total } = await getProducts({ limit: 5, offset: 5 });
    expect(items).toHaveLength(5);
    expect(total).toBe(products.length);
    const firstPage = await getProducts({ limit: 5 });
    expect(items.some((product) => firstPage.items.includes(product))).toBe(false);
  });

  it('finds products by slug and id', async () => {
    const [product] = products;
    expect(await getProductBySlug(product!.slug)).toEqual(product);
    expect(await getProductBySlug('does-not-exist')).toBeNull();
    expect(await getProductsByIds([product!.id, 'does-not-exist'])).toEqual([product]);
  });

  it('never relates a product to itself', async () => {
    const [product] = products;
    const related = await getRelatedProducts(product!, 4);
    expect(related.length).toBeGreaterThan(0);
    expect(related).not.toContain(product);
  });

  it('reports the catalogue’s price range in money', async () => {
    const amounts = products.map((product) => product.price.amount);
    expect(await getPriceRange()).toEqual({
      min: minorUnits(Math.min(...amounts)),
      max: minorUnits(Math.max(...amounts)),
    });
  });

  it('resolves add-ons in the catalogue', async () => {
    const ids = products[0]!.addOnIds;
    expect((await getAddOnsByIds(ids)).map((addOn) => addOn.id).sort()).toEqual([...ids].sort());
  });
});

describe('shop URL params', () => {
  it('falls back to defaults on empty or invalid input', () => {
    const defaults = { flowers: [], colors: [], inStock: false, sort: 'featured', page: 1 };
    expect(parseShopParams({})).toMatchObject(defaults);
    expect(parseShopParams({ sort: 'cheapest', page: '-3', price: 'free' })).toMatchObject({
      ...defaults,
      price: undefined,
    });
    expect(parseShopParams({ page: 'abc' }).page).toBe(1);
  });

  it('reads comma lists and repeated params', () => {
    expect(parseShopParams({ flower: 'roses,tulipes' }).flowers).toEqual(['roses', 'tulipes']);
    expect(parseShopParams({ occasion: ['a', 'b'] }).occasion).toBe('a');
  });

  it('builds short links', () => {
    expect(toShopHref({})).toBe('/shop');
    expect(toShopHref({ sort: 'featured', page: 1 })).toBe('/shop');
    expect(toShopHref({ flowers: ['roses', 'lys'], inStock: true, page: 2 })).toEqual({
      pathname: '/shop',
      query: { flower: 'roses,lys', stock: '1', page: '2' },
    });
  });

  it('turns filters into a data query', () => {
    const range = shopConfig.priceRanges[1]!;
    const query = toProductQuery(parseShopParams({ price: range.id, page: '3' }));
    expect(query).toMatchObject({
      minPrice: range.min,
      maxPrice: range.max,
      limit: shopConfig.pageSize,
      offset: shopConfig.pageSize * 2,
    });
  });

  it('counts active filters, not sort or page', () => {
    expect(countActiveFilters(parseShopParams({ sort: 'newest', page: '2' }))).toBe(0);
    const filters = parseShopParams({ occasion: 'a', flower: 'x,y', color: 'z', stock: '1' });
    expect(countActiveFilters(filters)).toBe(5);
  });
});

describe('product helpers', () => {
  const [base] = products;
  const classic = { id: 'classic' as const, price: minorUnits(100) };
  const deluxe = { id: 'deluxe' as const, price: minorUnits(200) };

  it('preselects Deluxe when offered, else the first size', () => {
    expect(getDefaultVariant({ ...base!, variants: [classic, deluxe] })).toEqual(deluxe);
    expect(getDefaultVariant({ ...base!, variants: [classic] })).toEqual(classic);
  });

  it('hides the size choice for single-size products', () => {
    expect(hasSizeChoice({ ...base!, variants: [classic] })).toBe(false);
    expect(hasSizeChoice({ ...base!, variants: [classic, deluxe] })).toBe(true);
  });

  it('puts sold out first among badges', () => {
    const product = { ...base!, inStock: false, tags: ['bestseller', 'new'] };
    expect(getProductBadges(product)).toEqual(['soldOut', 'new', 'bestseller']);
  });
});

describe('small formatters', () => {
  it('formats times for each language', () => {
    expect(formatTimeOfDay('14:00', 'fr').replace(/\s/g, ' ')).toBe('14 h');
    expect(formatTimeOfDay('14:00', 'en').replace(/\s/g, ' ')).toBe('2 pm');
    // Browsers and Node may word this one differently, so only the numbers are checked.
    expect(formatTimeOfDay('09:30', 'fr')).toMatch(/^0?9\D+30$/);
  });

  it('builds WhatsApp links from digits only, encoding the message', () => {
    expect(whatsappUrl({ phone: '+212 600-000' })).toBe('https://wa.me/212600000');
    expect(whatsappUrl({ phone: '212600000', message: 'Salut & merci' })).toBe(
      'https://wa.me/212600000?text=Salut%20%26%20merci',
    );
  });
});

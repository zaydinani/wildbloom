import { slugify, type AdminProduct } from '@wildbloom/shared';
import { describe, expect, it } from 'vitest';
import { formatMoneyInput, parseMoneyInput } from '@/features/admin/moneyInput';
import { productActionError } from '@/features/admin/products/productErrors';
import {
  emptyProductValues,
  hasLocaleErrors,
  productToValues,
  toggleId,
  valuesToInput,
  type ProductFormValues,
} from '@/features/admin/products/productFormValues';
import {
  parseProductQuery,
  productSortHref,
  productsHref,
  toProductParams,
} from '@/features/admin/products/productQuery';
import { AdminApiError } from '@/lib/admin-api';

describe('money typed in the dashboard', () => {
  it('reads whole amounts, comma or dot decimals, and spaces', () => {
    expect(parseMoneyInput('450', 'MAD')).toBe(45000);
    expect(parseMoneyInput('450,5', 'MAD')).toBe(45050);
    expect(parseMoneyInput('450.05', 'MAD')).toBe(45005);
    expect(parseMoneyInput(' 1 200 ', 'MAD')).toBe(120000);
    expect(parseMoneyInput('1 200,00', 'MAD')).toBe(120000);
    expect(parseMoneyInput('0', 'MAD')).toBe(0);
  });

  it('refuses anything that is not an amount', () => {
    for (const text of ['', 'abc', '12,345', '-5', '4.5.6', '1e3', '450 MAD']) {
      expect(parseMoneyInput(text, 'MAD')).toBeNull();
    }
  });

  it('follows the currency’s decimals', () => {
    expect(parseMoneyInput('500', 'JPY')).toBe(500);
    expect(parseMoneyInput('500,5', 'JPY')).toBeNull();
  });

  it('writes minor units back the way each language types them', () => {
    expect(formatMoneyInput(45000, 'MAD', 'fr')).toBe('450');
    expect(formatMoneyInput(45050, 'MAD', 'fr')).toBe('450,50');
    expect(formatMoneyInput(45005, 'MAD', 'en')).toBe('450.05');
    expect(parseMoneyInput(formatMoneyInput(12345, 'MAD', 'fr'), 'MAD')).toBe(12345);
  });
});

describe('slugify', () => {
  it('makes URL slugs from names in either language', () => {
    expect(slugify('Jardin d’Été')).toBe('jardin-d-ete');
    expect(slugify('  Roses & Pivoines  ')).toBe('roses-pivoines');
    expect(slugify('Ça Fleurit !')).toBe('ca-fleurit');
    expect(slugify('***')).toBe('');
    expect(slugify('a'.repeat(100))).toHaveLength(80);
  });
});

/** A form filled in correctly. */
function filled(): ProductFormValues {
  const values = emptyProductValues();
  for (const code of ['fr', 'en'] as const) {
    values.translations[code] = {
      name: `Bouquet ${code}`,
      slug: '',
      shortDescription: 'Court',
      description: 'Long',
      seoTitle: '',
      seoDescription: '',
    };
  }
  values.variants.classic.price = '450,50';
  values.images = [
    { url: 'https://api.shop.test/uploads/a.png', alt: { fr: 'Photo', en: 'Photo' } },
  ];
  return values;
}

describe('product form values', () => {
  it('starts with the Classic size only, in stock and visible', () => {
    const values = emptyProductValues();
    expect(values.variants.classic.enabled).toBe(true);
    expect(values.variants.deluxe.enabled).toBe(false);
    expect(values).toMatchObject({ inStock: true, featured: false, active: true, sortOrder: '0' });
  });

  it('turns a valid form into the API input, prices in minor units', () => {
    const values = filled();
    values.variants.grand = {
      enabled: true,
      price: '800',
      details: { fr: '20 tiges', en: '20 stems' },
    };
    values.variants.deluxe.price = 'not used while unticked';
    values.sortOrder = '12';
    const result = valuesToInput(values, 'MAD');
    expect(result.errors).toBeUndefined();
    expect(result.input?.variants).toEqual([
      { size: 'classic', price: 45050, details: { fr: '', en: '' } },
      { size: 'grand', price: 80000, details: { fr: '20 tiges', en: '20 stems' } },
    ]);
    expect(result.input?.sortOrder).toBe(12);
  });

  it('reports errors by field, sizes by name rather than position', () => {
    const values = filled();
    values.translations.en.name = '';
    values.translations.fr.slug = 'Pas Valide';
    values.variants.classic.enabled = false;
    values.variants.grand = { enabled: true, price: 'abc', details: { fr: '', en: '' } };
    values.images[0]!.alt.en = '';
    values.sortOrder = '-1';
    const { errors } = valuesToInput(values, 'MAD');
    expect(errors).toEqual({
      'translations.en.name': 'required',
      'translations.fr.slug': 'slug',
      'variants.grand.price': 'price',
      'images.0.alt.en': 'required',
      sortOrder: 'sortOrder',
    });
    expect(hasLocaleErrors(errors!, 'en')).toBe(true);
    expect(hasLocaleErrors(errors!, 'fr')).toBe(true);
  });

  it('asks for a price, a size and a photo', () => {
    const values = filled();
    values.variants.classic.price = '';
    expect(valuesToInput(values, 'MAD').errors).toEqual({ 'variants.classic.price': 'required' });

    values.variants.classic.price = '0';
    expect(valuesToInput(values, 'MAD').errors).toEqual({
      'variants.classic.price': 'pricePositive',
    });

    values.variants.classic.enabled = false;
    values.images = [];
    expect(valuesToInput(values, 'MAD').errors).toEqual({
      variants: 'variantRequired',
      images: 'imageRequired',
    });
  });

  it('flags only the tab that has errors', () => {
    expect(hasLocaleErrors({ 'variants.deluxe.details.fr': 'tooLong' }, 'fr')).toBe(true);
    expect(hasLocaleErrors({ 'variants.deluxe.details.fr': 'tooLong' }, 'en')).toBe(false);
    expect(hasLocaleErrors({ 'variants.classic.price': 'price' }, 'fr')).toBe(false);
  });

  it('loads a saved product with prices written for the language', () => {
    const product: AdminProduct = {
      ...valuesToInput(filled(), 'MAD').input!,
      variants: [{ size: 'deluxe', price: 65000, details: { fr: 'XL', en: 'XL' } }],
      id: 'p-1',
      currency: 'MAD',
      hasOrders: true,
      createdAt: '2026-11-17T00:00:00.000Z',
      updatedAt: '2026-11-17T00:00:00.000Z',
    };
    const values = productToValues(product, 'en');
    expect(values.variants.classic.enabled).toBe(false);
    expect(values.variants.deluxe).toEqual({
      enabled: true,
      price: '650',
      details: { fr: 'XL', en: 'XL' },
    });
    expect(valuesToInput(values, 'MAD').input?.variants[0]?.price).toBe(65000);
  });

  it('adds and removes ids once', () => {
    expect(toggleId(['a'], 'b', true)).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'b', true)).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a', false)).toEqual(['b']);
  });
});

describe('products list URL', () => {
  it('reads the URL, dropping only invalid params', () => {
    const query = parseProductQuery({ stock: 'out', page: '2', status: 'weird' });
    expect(query).toMatchObject({ stock: 'out', page: 2, sort: 'sortOrder', dir: 'asc' });
    expect(query.status).toBeUndefined();
  });

  it('leaves defaults out of the URL and goes back to page 1 on a filter change', () => {
    const query = parseProductQuery({ q: 'rose', page: '3' });
    expect(toProductParams(query)).toEqual({ q: 'rose', page: '3' });
    expect(productsHref(query, { stock: 'in' })).toEqual({
      pathname: '/admin/products',
      query: { q: 'rose', stock: 'in' },
    });
    expect(productsHref(query, { page: 4 }).query).toEqual({ q: 'rose', page: '4' });
  });

  it('flips the direction when sorting by the same column again', () => {
    const query = parseProductQuery({});
    expect(productSortHref(query, 'sortOrder').query).toEqual({ dir: 'desc' });
    expect(productSortHref(query, 'price').query).toEqual({ sort: 'price' });
  });
});

describe('product action errors', () => {
  it('keeps the codes it can explain and treats the rest as unavailable', () => {
    expect(productActionError(new AdminApiError(409, 'PRODUCT_HAS_ORDERS', ''))).toBe(
      'PRODUCT_HAS_ORDERS',
    );
    expect(productActionError(new AdminApiError(413, 'FILE_TOO_LARGE', ''))).toBe('FILE_TOO_LARGE');
    expect(productActionError(new AdminApiError(500, 'INTERNAL_ERROR', ''))).toBe('UNAVAILABLE');
    expect(productActionError(new Error('network'))).toBe('UNAVAILABLE');
  });
});

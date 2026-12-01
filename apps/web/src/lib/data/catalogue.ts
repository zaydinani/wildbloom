import type { z } from 'zod';
import { addOns as rawAddOns } from '@/data/addOns';
import { categories as rawCategories } from '@/data/categories';
import { homeContent as rawHomeContent } from '@/data/home';
import { occasions as rawOccasions } from '@/data/occasions';
import { aboutContent as rawAboutContent } from '@/data/pages';
import { products as rawProducts } from '@/data/products';
import { colors as rawColors, flowerTypes as rawFlowerTypes } from '@/data/taxonomy';
import { isSameMoney, minMoney } from '@/lib/money';
import {
  addOnSchema,
  categorySchema,
  colorSchema,
  flowerTypeSchema,
  occasionSchema,
  locales,
  productSchema,
  type Localized,
  type Money,
} from '@wildbloom/shared';
import { aboutContentSchema, homeContentSchema, shopMoneySchema } from './schemas';

/*
 * The mock data, checked once when it loads. A mistake in a data file (a missing
 * translation, a mistyped category id) stops the build with a message naming the
 * entry, instead of showing up as a blank card in production.
 */

function validate<T>(label: string, schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const problems = result.error.issues
    .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid ${label} data:\n${problems}`);
}

function assertUnique(label: string, field: string, values: string[]) {
  const duplicate = values.find((value, index) => values.indexOf(value) !== index);
  if (duplicate) throw new Error(`Duplicate ${label} ${field}: "${duplicate}".`);
}

function assertKnownIds(label: string, ids: string[], known: { id: string }[]) {
  const unknown = ids.find((id) => !known.some((entry) => entry.id === id));
  if (unknown) throw new Error(`${label} refers to an unknown id: "${unknown}".`);
}

export const addOns = rawAddOns.map((entry) => validate('add-on', addOnSchema, entry));
export const categories = rawCategories.map((entry) => validate('category', categorySchema, entry));
export const occasions = rawOccasions.map((entry) => validate('occasion', occasionSchema, entry));
export const flowerTypes = rawFlowerTypes.map((entry) =>
  validate('flower type', flowerTypeSchema, entry),
);
export const colors = rawColors.map((entry) => validate('colour', colorSchema, entry));
// Mock products have one slug for every language; give them the same `slugs`
// the API sends, so both data sources return the same shape.
export const products = rawProducts
  .map((entry) => validate('product', productSchema, entry))
  .map((product) => ({
    ...product,
    slugs:
      product.slugs ??
      (Object.fromEntries(locales.map((locale) => [locale, product.slug])) as Localized),
  }));
export const homeContent = validate('home content', homeContentSchema, rawHomeContent);
export const aboutContent = validate('about content', aboutContentSchema, rawAboutContent);

assertUnique(
  'product',
  'id',
  products.map((product) => product.id),
);
assertUnique(
  'product',
  'slug',
  products.map((product) => product.slug),
);
assertUnique(
  'category',
  'slug',
  categories.map((category) => category.slug),
);
assertUnique(
  'occasion',
  'slug',
  occasions.map((occasion) => occasion.slug),
);
assertKnownIds('Home content', homeContent.featuredCategoryIds, categories);

/** Every price must be in the shop's currency, or totals would mix currencies. */
function assertShopCurrency(label: string, prices: Money[]) {
  for (const price of prices) validate(label, shopMoneySchema, price);
}

for (const addOn of addOns) assertShopCurrency(`add-on "${addOn.id}"`, [addOn.price]);

for (const product of products) {
  const label = `Product "${product.id}"`;
  assertShopCurrency(label, [product.price, ...product.variants.map((variant) => variant.price)]);
  assertKnownIds(label, product.addOnIds, addOns);
  assertKnownIds(label, product.categoryIds, categories);
  assertKnownIds(label, product.occasionIds, occasions);
  assertKnownIds(label, product.flowerTypeIds, flowerTypes);
  assertKnownIds(label, product.colorIds, colors);
  // Listings and sorting read `price`, so it must match the cheapest size on offer.
  const cheapest = minMoney(product.variants.map((variant) => variant.price));
  if (!isSameMoney(product.price, cheapest)) {
    throw new Error(`${label}: price must equal its cheapest variant.`);
  }
}

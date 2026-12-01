import { z } from 'zod';
import { priceInputSchema } from './adminProducts';
import type { Localized } from './locale';
import type { Money } from './money';

/*
 * Categories, occasions and add-ons in the dashboard (STAFF and OWNER).
 * Validation messages are translation keys (admin.catalog.fieldErrors.<key>).
 */

const text = (max: number) => z.string().trim().min(1, 'required').max(max, 'tooLong');
const slug = z
  .string()
  .trim()
  .max(80, 'tooLong')
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'slug');
const imageUrl = z.url('url').max(500, 'tooLong');
const sortOrder = z
  .number({ error: 'sortOrder' })
  .int('sortOrder')
  .min(0, 'sortOrder')
  .max(100_000, 'sortOrder');

/** The two kinds of grouping the shop filters by: same shape, separate tables. */
export const taxonomyKinds = ['categories', 'occasions'] as const;
export type TaxonomyKind = (typeof taxonomyKinds)[number];

const taxonomyTranslation = z.object({
  name: text(80),
  /** Empty: made from the name, unique in that language. */
  slug,
  description: text(500),
  imageAlt: text(200),
});

export const taxonomyInputSchema = z.object({
  translations: z.object({ fr: taxonomyTranslation, en: taxonomyTranslation }),
  imageUrl,
  sortOrder,
});
export type TaxonomyInput = z.output<typeof taxonomyInputSchema>;

/** A category or occasion as the dashboard edits it. */
export interface AdminTaxonomyItem extends TaxonomyInput {
  id: string;
  /** Products linked to it: it can't be deleted while this is above 0. */
  productCount: number;
  updatedAt: string;
}

const addOnTranslation = z.object({
  name: text(80),
  description: text(300),
  imageAlt: text(200),
});

export const addOnInputSchema = z.object({
  translations: z.object({ fr: addOnTranslation, en: addOnTranslation }),
  price: priceInputSchema,
  imageUrl,
  /** False: hidden from the shop and from new products. */
  active: z.boolean(),
  sortOrder,
});
export type AddOnInput = z.output<typeof addOnInputSchema>;

export interface AdminAddOn extends AddOnInput {
  id: string;
  currency: string;
  productCount: number;
  updatedAt: string;
}

/** Answer of the list endpoints. */
export interface AdminItems<T> {
  items: T[];
}

/** Name of each item in a list, for pickers and headings. */
export type NamedItem = { id: string; name: Localized; price?: Money };

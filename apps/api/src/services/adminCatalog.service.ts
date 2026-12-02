import {
  locales,
  type AddOnInput,
  type AdminAddOn,
  type AdminTaxonomyItem,
  type Locale,
  type TaxonomyInput,
  type TaxonomyKind,
} from '@wildbloom/shared';
import { Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/httpError';
import { prisma } from '../lib/prisma';
import { pickSlug } from '../lib/slug';
import { releaseImages } from './imageCleanup.service';
import { revalidateStorefront } from './revalidation.service';
import { getPublicSettings } from './settings.service';

/*
 * Categories, occasions and add-ons in the dashboard (STAFF and OWNER).
 * Categories and occasions have the same shape in separate tables; one row
 * that products still use can't be deleted. Writes refresh the storefront.
 */

type Tx = Prisma.TransactionClient;

type TranslationRow = {
  locale: Locale;
  name: string;
  slug: string;
  description: string;
  imageAlt: string;
};
type TaxonomyRow = {
  id: string;
  imageUrl: string;
  sortOrder: number;
  updatedAt: Date;
  translations: TranslationRow[];
  _count: { products: number };
};

const include = { translations: true, _count: { select: { products: true } } } as const;

const notFoundCode = { categories: 'CATEGORY_NOT_FOUND', occasions: 'OCCASION_NOT_FOUND' } as const;
const notFound = (kind: TaxonomyKind) =>
  new HttpError(404, notFoundCode[kind], `No ${kind.slice(0, -1)} with this id.`);

/** The table pair for a kind, inside a transaction or not. */
function tables(kind: TaxonomyKind, db: Tx = prisma) {
  if (kind === 'categories') {
    return {
      findMany: () =>
        db.category.findMany({ include, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
      findOne: (id: string) => db.category.findUnique({ where: { id }, include }),
      create: (data: { imageUrl: string; sortOrder: number }) =>
        db.category.create({ data, select: { id: true } }),
      update: (id: string, data: { imageUrl: string; sortOrder: number }) =>
        db.category.update({ where: { id }, data, select: { id: true } }),
      removeIfUnused: (id: string) =>
        db.category.deleteMany({ where: { id, products: { none: {} } } }),
      slugOwner: async (locale: Locale, slug: string) =>
        (
          await db.categoryTranslation.findUnique({
            where: { locale_slug: { locale, slug } },
            select: { categoryId: true },
          })
        )?.categoryId,
      upsertTranslation: (id: string, locale: Locale, data: Omit<TranslationRow, 'locale'>) =>
        db.categoryTranslation.upsert({
          where: { categoryId_locale: { categoryId: id, locale } },
          create: { categoryId: id, locale, ...data },
          update: data,
        }),
    };
  }
  return {
    findMany: () =>
      db.occasion.findMany({ include, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
    findOne: (id: string) => db.occasion.findUnique({ where: { id }, include }),
    create: (data: { imageUrl: string; sortOrder: number }) =>
      db.occasion.create({ data, select: { id: true } }),
    update: (id: string, data: { imageUrl: string; sortOrder: number }) =>
      db.occasion.update({ where: { id }, data, select: { id: true } }),
    removeIfUnused: (id: string) =>
      db.occasion.deleteMany({ where: { id, products: { none: {} } } }),
    slugOwner: async (locale: Locale, slug: string) =>
      (
        await db.occasionTranslation.findUnique({
          where: { locale_slug: { locale, slug } },
          select: { occasionId: true },
        })
      )?.occasionId,
    upsertTranslation: (id: string, locale: Locale, data: Omit<TranslationRow, 'locale'>) =>
      db.occasionTranslation.upsert({
        where: { occasionId_locale: { occasionId: id, locale } },
        create: { occasionId: id, locale, ...data },
        update: data,
      }),
  };
}

function toTaxonomyItem(row: TaxonomyRow): AdminTaxonomyItem {
  const translation = (locale: Locale) => {
    const t = row.translations.find((candidate) => candidate.locale === locale);
    return {
      name: t?.name ?? '',
      slug: t?.slug ?? '',
      description: t?.description ?? '',
      imageAlt: t?.imageAlt ?? '',
    };
  };
  return {
    id: row.id,
    translations: { fr: translation('fr'), en: translation('en') },
    imageUrl: row.imageUrl,
    sortOrder: row.sortOrder,
    productCount: row._count.products,
    updatedAt: row.updatedAt.toISOString(),
  };
}

// Product pages show their categories and occasions: refresh both caches.
const refreshTaxonomy = () => revalidateStorefront(['categories', 'products']);

export async function listTaxonomy(kind: TaxonomyKind): Promise<AdminTaxonomyItem[]> {
  return (await tables(kind).findMany()).map(toTaxonomyItem);
}

export async function getTaxonomyItem(kind: TaxonomyKind, id: string): Promise<AdminTaxonomyItem> {
  const row = await tables(kind).findOne(id);
  if (!row) throw notFound(kind);
  return toTaxonomyItem(row);
}

async function writeTaxonomyTexts(kind: TaxonomyKind, tx: Tx, id: string, input: TaxonomyInput) {
  const table = tables(kind, tx);
  for (const locale of locales) {
    const text = input.translations[locale];
    const slug = await pickSlug({
      locale,
      requested: text.slug,
      name: text.name,
      fallback: kind === 'categories' ? 'categorie' : 'occasion',
      isFree: async (candidate) => {
        const owner = await table.slugOwner(locale, candidate);
        return !owner || owner === id;
      },
    });
    await table.upsertTranslation(id, locale, {
      name: text.name,
      slug,
      description: text.description,
      imageAlt: text.imageAlt,
    });
  }
}

export async function createTaxonomyItem(
  kind: TaxonomyKind,
  input: TaxonomyInput,
): Promise<AdminTaxonomyItem> {
  const id = await prisma.$transaction(async (tx) => {
    const { id } = await tables(kind, tx).create({
      imageUrl: input.imageUrl,
      sortOrder: input.sortOrder,
    });
    await writeTaxonomyTexts(kind, tx, id, input);
    return id;
  });
  await refreshTaxonomy();
  return getTaxonomyItem(kind, id);
}

export async function updateTaxonomyItem(
  kind: TaxonomyKind,
  id: string,
  input: TaxonomyInput,
): Promise<AdminTaxonomyItem> {
  const previousImage = await prisma.$transaction(async (tx) => {
    const current = await tables(kind, tx).findOne(id);
    if (!current) throw notFound(kind);
    await tables(kind, tx).update(id, { imageUrl: input.imageUrl, sortOrder: input.sortOrder });
    await writeTaxonomyTexts(kind, tx, id, input);
    return current.imageUrl;
  });
  await refreshTaxonomy();
  if (previousImage !== input.imageUrl) await releaseImages([previousImage]);
  return getTaxonomyItem(kind, id);
}

/** Refused while products use it: the shop would lose a filter they appear under. */
export async function deleteTaxonomyItem(kind: TaxonomyKind, id: string): Promise<void> {
  const row = await tables(kind).findOne(id);
  if (!row) throw notFound(kind);
  if (row._count.products > 0) {
    throw new HttpError(409, 'IN_USE', 'Products still use it.', {
      productCount: row._count.products,
    });
  }
  // One statement: a product linked in the meantime keeps the row (links would cascade).
  const { count } = await tables(kind).removeIfUnused(id);
  if (count === 0) throw new HttpError(409, 'IN_USE', 'Products still use it.');
  await refreshTaxonomy();
  await releaseImages([row.imageUrl]);
}

// ─── Add-ons ────────────────────────────────────────────────────────────────

const addOnInclude = { translations: true, _count: { select: { products: true } } } as const;
type AddOnRow = Prisma.AddOnGetPayload<{ include: typeof addOnInclude }>;

const addOnNotFound = () => new HttpError(404, 'ADD_ON_NOT_FOUND', 'No add-on with this id.');

function toAdminAddOn(row: AddOnRow): AdminAddOn {
  const translation = (locale: Locale) => {
    const t = row.translations.find((candidate) => candidate.locale === locale);
    return { name: t?.name ?? '', description: t?.description ?? '', imageAlt: t?.imageAlt ?? '' };
  };
  return {
    id: row.id,
    translations: { fr: translation('fr'), en: translation('en') },
    price: row.price,
    currency: row.currency,
    imageUrl: row.imageUrl,
    active: row.active,
    sortOrder: row.sortOrder,
    productCount: row._count.products,
    updatedAt: row.updatedAt.toISOString(),
  };
}

// Add-ons are cached with the products (they appear on product pages).
const refreshAddOns = () => revalidateStorefront(['products']);

export async function listAddOns(): Promise<AdminAddOn[]> {
  const rows = await prisma.addOn.findMany({
    include: addOnInclude,
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
  return rows.map(toAdminAddOn);
}

export async function getAddOn(id: string): Promise<AdminAddOn> {
  const row = await prisma.addOn.findUnique({ where: { id }, include: addOnInclude });
  if (!row) throw addOnNotFound();
  return toAdminAddOn(row);
}

async function writeAddOnTexts(tx: Tx, addOnId: string, input: AddOnInput) {
  for (const locale of locales) {
    const data = input.translations[locale];
    await tx.addOnTranslation.upsert({
      where: { addOnId_locale: { addOnId, locale } },
      create: { addOnId, locale, ...data },
      update: data,
    });
  }
}

export async function createAddOn(input: AddOnInput): Promise<AdminAddOn> {
  const { currency } = await getPublicSettings();
  const id = await prisma.$transaction(async (tx) => {
    const { id } = await tx.addOn.create({
      data: {
        price: input.price,
        currency,
        imageUrl: input.imageUrl,
        active: input.active,
        sortOrder: input.sortOrder,
      },
      select: { id: true },
    });
    await writeAddOnTexts(tx, id, input);
    return id;
  });
  await refreshAddOns();
  return getAddOn(id);
}

export async function updateAddOn(id: string, input: AddOnInput): Promise<AdminAddOn> {
  const { currency } = await getPublicSettings();
  const previousImage = await prisma.$transaction(async (tx) => {
    const current = await tx.addOn.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!current) throw addOnNotFound();
    await tx.addOn.update({
      where: { id },
      data: {
        price: input.price,
        currency,
        imageUrl: input.imageUrl,
        active: input.active,
        sortOrder: input.sortOrder,
      },
    });
    await writeAddOnTexts(tx, id, input);
    return current.imageUrl;
  });
  await refreshAddOns();
  if (previousImage !== input.imageUrl) await releaseImages([previousImage]);
  return getAddOn(id);
}

/** Quick switch from the list. */
export async function setAddOnActive(id: string, active: boolean): Promise<AdminAddOn> {
  try {
    await prisma.addOn.update({ where: { id }, data: { active } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw addOnNotFound();
    }
    throw error;
  }
  await refreshAddOns();
  return getAddOn(id);
}

/** Refused while products offer it; past orders keep their own copy of name and price. */
export async function deleteAddOn(id: string): Promise<void> {
  const row = await prisma.addOn.findUnique({ where: { id }, include: addOnInclude });
  if (!row) throw addOnNotFound();
  if (row._count.products > 0) {
    throw new HttpError(409, 'IN_USE', 'Products still offer it.', {
      productCount: row._count.products,
    });
  }
  const { count } = await prisma.addOn.deleteMany({ where: { id, products: { none: {} } } });
  if (count === 0) throw new HttpError(409, 'IN_USE', 'Products still offer it.');
  await refreshAddOns();
  await releaseImages([row.imageUrl]);
}

import {
  locales,
  variantSizeLabels,
  type AdminProduct,
  type AdminProductList,
  type AdminProductListQuery,
  type Locale,
  type ProductInput,
  type VariantSize,
} from '@wildbloom/shared';
import { Prisma, VariantSize as DbVariantSize } from '../generated/prisma/client';
import { HttpError } from '../lib/httpError';
import { prisma } from '../lib/prisma';
import { pickSlug } from '../lib/slug';
import { droppedUrls, releaseImages } from './imageCleanup.service';
import { revalidateStorefront } from './revalidation.service';
import { getPublicSettings } from './settings.service';

/*
 * Products in the dashboard (STAFF and OWNER). Every write refreshes the
 * storefront's cached product pages.
 */

type Tx = Prisma.TransactionClient;

const notFound = () => new HttpError(404, 'PRODUCT_NOT_FOUND', 'No product with this id.');
const toDbSize = (size: VariantSize) => size.toUpperCase() as DbVariantSize;
const toSize = (size: DbVariantSize) => size.toLowerCase() as VariantSize;

const productInclude = {
  translations: true,
  variants: { include: { translations: true }, orderBy: { sortOrder: 'asc' } },
  images: { include: { translations: true }, orderBy: { position: 'asc' } },
  addOns: { select: { addOnId: true } },
  categories: { select: { categoryId: true } },
  occasions: { select: { occasionId: true } },
  flowerTypes: { select: { flowerTypeId: true } },
  colors: { select: { colorId: true } },
  _count: { select: { orderItems: true } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

const byLocale = <T extends { locale: Locale }>(rows: T[], locale: Locale) =>
  rows.find((row) => row.locale === locale);

function toAdminProduct(row: ProductRow): AdminProduct {
  const translation = (locale: Locale) => {
    const t = byLocale(row.translations, locale);
    return {
      name: t?.name ?? '',
      slug: t?.slug ?? '',
      shortDescription: t?.shortDescription ?? '',
      description: t?.description ?? '',
      seoTitle: t?.seoTitle ?? '',
      seoDescription: t?.seoDescription ?? '',
    };
  };
  return {
    id: row.id,
    translations: { fr: translation('fr'), en: translation('en') },
    variants: row.variants.map((variant) => ({
      size: toSize(variant.size),
      price: variant.price,
      details: {
        fr: byLocale(variant.translations, 'fr')?.details ?? '',
        en: byLocale(variant.translations, 'en')?.details ?? '',
      },
    })),
    images: row.images.map((image) => ({
      url: image.url,
      alt: {
        fr: byLocale(image.translations, 'fr')?.alt ?? '',
        en: byLocale(image.translations, 'en')?.alt ?? '',
      },
    })),
    addOnIds: row.addOns.map((link) => link.addOnId),
    categoryIds: row.categories.map((link) => link.categoryId),
    occasionIds: row.occasions.map((link) => link.occasionId),
    flowerTypeIds: row.flowerTypes.map((link) => link.flowerTypeId),
    colorIds: row.colors.map((link) => link.colorId),
    tags: row.tags,
    inStock: row.inStock,
    featured: row.featured,
    active: row.active,
    sortOrder: row.sortOrder,
    currency: row.currency,
    hasOrders: row._count.orderItems > 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function loadProduct(id: string, client: Tx | typeof prisma = prisma): Promise<AdminProduct> {
  const row = await client.product.findUnique({ where: { id }, include: productInclude });
  if (!row) throw notFound();
  return toAdminProduct(row);
}

// ─── List ───────────────────────────────────────────────────────────────────

export async function listProducts(query: AdminProductListQuery): Promise<AdminProductList> {
  const where: Prisma.ProductWhereInput = {
    ...(query.q && {
      OR: [
        { id: { contains: query.q, mode: 'insensitive' } },
        { translations: { some: { name: { contains: query.q, mode: 'insensitive' } } } },
      ],
    }),
    ...(query.category && { categories: { some: { categoryId: query.category } } }),
    ...(query.status && { active: query.status === 'active' }),
    ...(query.stock && { inStock: query.stock === 'in' }),
  };
  const sortField = query.sort === 'price' ? 'basePrice' : query.sort;
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ [sortField]: query.dir }, { id: 'asc' }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        translations: { select: { locale: true, name: true, slug: true } },
        variants: { select: { price: true } },
        images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: rows.map((row) => {
      const prices = row.variants.map((variant) => variant.price);
      const money = (amount: number) => ({ amount, currency: row.currency });
      const name = (locale: Locale) => byLocale(row.translations, locale)?.name ?? '';
      return {
        id: row.id,
        name: { fr: name('fr'), en: name('en') },
        slug: byLocale(row.translations, 'fr')?.slug ?? '',
        imageUrl: row.images[0]?.url ?? null,
        minPrice: money(prices.length ? Math.min(...prices) : row.basePrice),
        maxPrice: money(prices.length ? Math.max(...prices) : row.basePrice),
        inStock: row.inStock,
        featured: row.featured,
        active: row.active,
        sortOrder: row.sortOrder,
        updatedAt: row.updatedAt.toISOString(),
      };
    }),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export const getProduct = (id: string) => loadProduct(id);

// ─── Writes ─────────────────────────────────────────────────────────────────

/** Every linked id must exist: a typo would otherwise fail deep in the database. */
async function checkReferences(tx: Tx, input: ProductInput) {
  const checks = [
    [
      'addOnIds',
      input.addOnIds,
      (ids: string[]) => tx.addOn.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    ],
    [
      'categoryIds',
      input.categoryIds,
      (ids: string[]) => tx.category.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    ],
    [
      'occasionIds',
      input.occasionIds,
      (ids: string[]) => tx.occasion.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    ],
    [
      'flowerTypeIds',
      input.flowerTypeIds,
      (ids: string[]) =>
        tx.flowerType.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    ],
    [
      'colorIds',
      input.colorIds,
      (ids: string[]) => tx.color.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    ],
  ] as const;
  for (const [field, ids, find] of checks) {
    if (ids.length === 0) continue;
    const found = new Set((await find([...ids])).map((row) => row.id));
    const unknown = ids.filter((id) => !found.has(id));
    if (unknown.length > 0) {
      throw new HttpError(422, 'UNKNOWN_REFERENCE', `Unknown ${field}.`, { field, ids: unknown });
    }
  }
}

/** A product slug for one language (see pickSlug). */
function resolveSlug(
  tx: Tx,
  locale: Locale,
  requested: string,
  name: string,
  productId: string | null,
): Promise<string> {
  return pickSlug({
    locale,
    requested,
    name,
    fallback: 'produit',
    isFree: async (slug) => {
      const owner = await tx.productTranslation.findUnique({
        where: { locale_slug: { locale, slug } },
        select: { productId: true },
      });
      return !owner || owner.productId === productId;
    },
  });
}

/** Writes everything but the product row itself: texts, sizes, images, links. */
async function writeDetails(tx: Tx, productId: string, input: ProductInput, currency: string) {
  for (const locale of locales) {
    const text = input.translations[locale];
    const data = {
      name: text.name,
      slug: await resolveSlug(tx, locale, text.slug, text.name, productId),
      shortDescription: text.shortDescription,
      description: text.description,
      seoTitle: text.seoTitle || null,
      seoDescription: text.seoDescription || null,
    };
    await tx.productTranslation.upsert({
      where: { productId_locale: { productId, locale } },
      create: { productId, locale, ...data },
      update: data,
    });
  }

  // Sizes: kept ones updated (their ids stay), removed ones deleted, new ones created.
  const sizes = input.variants.map((variant) => toDbSize(variant.size));
  await tx.productVariant.deleteMany({ where: { productId, size: { notIn: sizes } } });
  for (const [sortOrder, variant] of input.variants.entries()) {
    const size = toDbSize(variant.size);
    const { id: variantId } = await tx.productVariant.upsert({
      where: { productId_size: { productId, size } },
      create: { productId, size, price: variant.price, currency, sortOrder },
      update: { price: variant.price, currency, sortOrder },
    });
    for (const locale of locales) {
      const data = {
        label: variantSizeLabels[variant.size][locale],
        details: variant.details[locale] || null,
      };
      await tx.productVariantTranslation.upsert({
        where: { variantId_locale: { variantId, locale } },
        create: { variantId, locale, ...data },
        update: data,
      });
    }
  }

  // Images: replaced as a list (order and alts come from the form).
  await tx.productImage.deleteMany({ where: { productId } });
  for (const [position, image] of input.images.entries()) {
    await tx.productImage.create({
      data: {
        productId,
        url: image.url,
        position,
        translations: {
          create: locales.map((locale) => ({ locale, alt: image.alt[locale] })),
        },
      },
    });
  }

  await tx.productAddOn.deleteMany({ where: { productId } });
  await tx.productAddOn.createMany({
    data: input.addOnIds.map((addOnId) => ({ productId, addOnId })),
  });
  await tx.productCategory.deleteMany({ where: { productId } });
  await tx.productCategory.createMany({
    data: input.categoryIds.map((categoryId) => ({ productId, categoryId })),
  });
  await tx.productOccasion.deleteMany({ where: { productId } });
  await tx.productOccasion.createMany({
    data: input.occasionIds.map((occasionId) => ({ productId, occasionId })),
  });
  await tx.productFlowerType.deleteMany({ where: { productId } });
  await tx.productFlowerType.createMany({
    data: input.flowerTypeIds.map((flowerTypeId) => ({ productId, flowerTypeId })),
  });
  await tx.productColor.deleteMany({ where: { productId } });
  await tx.productColor.createMany({
    data: input.colorIds.map((colorId) => ({ productId, colorId })),
  });
}

const productRow = (input: ProductInput, currency: string) => ({
  // The storefront lists and sorts by the cheapest size.
  basePrice: Math.min(...input.variants.map((variant) => variant.price)),
  currency,
  inStock: input.inStock,
  featured: input.featured,
  active: input.active,
  sortOrder: input.sortOrder,
  tags: [...new Set(input.tags)],
});

const transaction = <T>(work: (tx: Tx) => Promise<T>) =>
  prisma.$transaction(work, { timeout: 20_000 });

export async function createProduct(input: ProductInput): Promise<AdminProduct> {
  const { currency } = await getPublicSettings();
  const product = await transaction(async (tx) => {
    await checkReferences(tx, input);
    const { id } = await tx.product.create({
      data: productRow(input, currency),
      select: { id: true },
    });
    await writeDetails(tx, id, input, currency);
    return loadProduct(id, tx);
  });
  await revalidateStorefront(['products']);
  return product;
}

export async function updateProduct(id: string, input: ProductInput): Promise<AdminProduct> {
  const { currency } = await getPublicSettings();
  let previousImages: string[] = [];
  const product = await transaction(async (tx) => {
    const current = await tx.product.findUnique({
      where: { id },
      select: { images: { select: { url: true } } },
    });
    if (!current) throw notFound();
    previousImages = current.images.map((image) => image.url);
    await checkReferences(tx, input);
    await tx.product.update({ where: { id }, data: productRow(input, currency) });
    await writeDetails(tx, id, input, currency);
    return loadProduct(id, tx);
  });
  await revalidateStorefront(['products']);
  // Photos removed from the product: delete their files if nothing else uses them.
  await releaseImages(
    droppedUrls(
      previousImages,
      input.images.map((image) => image.url),
    ),
  );
  return product;
}

/** The list's switches: in stock, featured, active (archive / restore). */
export async function quickUpdateProduct(
  id: string,
  change: { inStock?: boolean; featured?: boolean; active?: boolean },
): Promise<AdminProduct> {
  try {
    await prisma.product.update({ where: { id }, data: change });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw notFound();
    }
    throw error;
  }
  await revalidateStorefront(['products']);
  return loadProduct(id);
}

/**
 * Deletes a product that was never ordered. One that appears in orders is
 * refused (409 PRODUCT_HAS_ORDERS): archive it instead, so past orders keep
 * their link and the shop hides it.
 */
export async function deleteProduct(id: string): Promise<void> {
  let images: string[] = [];
  await transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id },
      select: { _count: { select: { orderItems: true } }, images: { select: { url: true } } },
    });
    if (!product) throw notFound();
    if (product._count.orderItems > 0) {
      throw new HttpError(
        409,
        'PRODUCT_HAS_ORDERS',
        'This product appears in orders: archive it instead of deleting it.',
      );
    }
    images = product.images.map((image) => image.url);
    // Texts, sizes, images and links go with it (cascade).
    await tx.product.delete({ where: { id } });
  });
  await revalidateStorefront(['products']);
  await releaseImages(images);
}

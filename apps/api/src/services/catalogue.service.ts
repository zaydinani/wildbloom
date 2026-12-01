import type {
  AddOn,
  Category,
  Color,
  FlowerType,
  Locale,
  Occasion,
  Product,
  ProductDetail,
  ProductList,
  ProductListQuery,
  ProductSort,
  VariantSize,
} from '@wildbloom/shared';
import type { Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/httpError';
import { pickLocale, toLocalized, toOptionalLocalized } from '../lib/localized';
import { prisma } from '../lib/prisma';

/*
 * The public catalogue. Rows are mapped to the @wildbloom/shared types the
 * storefront already renders: texts come back in every language (`{ fr, en }`),
 * and `locale` picks which language's slugs are returned.
 */

// ─── Products ───────────────────────────────────────────────────────────────

const byOrder = { sortOrder: 'asc' } as const;

const productInclude = {
  translations: true,
  variants: { include: { translations: true }, orderBy: byOrder },
  images: { include: { translations: true }, orderBy: { position: 'asc' } },
  // Only add-ons still on sale.
  addOns: {
    where: { addOn: { active: true } },
    select: { addOnId: true, addOn: { select: { sortOrder: true } } },
  },
  categories: { select: { categoryId: true, category: { select: { sortOrder: true } } } },
  occasions: { select: { occasionId: true, occasion: { select: { sortOrder: true } } } },
  flowerTypes: { select: { flowerTypeId: true, flowerType: { select: { sortOrder: true } } } },
  colors: { select: { colorId: true, color: { select: { sortOrder: true } } } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** Linked ids in the linked table's display order. */
const idsInOrder = <T>(links: T[], id: (link: T) => string, order: (link: T) => number) =>
  [...links].sort((a, b) => order(a) - order(b)).map(id);

function toProduct(row: ProductRow, locale: Locale): Product {
  const money = (amount: number) => ({ amount, currency: row.currency });
  return {
    id: row.id,
    slug: pickLocale(row.translations, locale, (t) => t.slug),
    slugs: toLocalized(row.translations, (t) => t.slug),
    name: toLocalized(row.translations, (t) => t.name),
    shortDescription: toLocalized(row.translations, (t) => t.shortDescription),
    description: toLocalized(row.translations, (t) => t.description),
    images: row.images.map((image) => ({
      src: image.url,
      alt: toLocalized(image.translations, (t) => t.alt),
    })),
    price: money(row.basePrice),
    variants: row.variants.map((variant) => {
      const details = toOptionalLocalized(variant.translations, (t) => t.details);
      return {
        id: variant.size.toLowerCase() as VariantSize,
        price: { amount: variant.price, currency: variant.currency },
        ...(details && { details }),
      };
    }),
    addOnIds: idsInOrder(
      row.addOns,
      (l) => l.addOnId,
      (l) => l.addOn.sortOrder,
    ),
    categoryIds: idsInOrder(
      row.categories,
      (l) => l.categoryId,
      (l) => l.category.sortOrder,
    ),
    occasionIds: idsInOrder(
      row.occasions,
      (l) => l.occasionId,
      (l) => l.occasion.sortOrder,
    ),
    flowerTypeIds: idsInOrder(
      row.flowerTypes,
      (l) => l.flowerTypeId,
      (l) => l.flowerType.sortOrder,
    ),
    colorIds: idsInOrder(
      row.colors,
      (l) => l.colorId,
      (l) => l.color.sortOrder,
    ),
    tags: row.tags,
    inStock: row.inStock,
    featured: row.featured,
    // A calendar date, like the storefront's data ("2026-03-02").
    createdAt: row.createdAt.toISOString().slice(0, 10),
  };
}

// Ties keep the shop's own order (sortOrder), like the storefront's stable sort.
const productOrder: Record<ProductSort, Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ featured: 'desc' }, { createdAt: 'desc' }, byOrder],
  newest: [{ createdAt: 'desc' }, byOrder],
  'price-asc': [{ basePrice: 'asc' }, byOrder],
  'price-desc': [{ basePrice: 'desc' }, byOrder],
  manual: [byOrder],
};

function productWhere(query: ProductListQuery): Prisma.ProductWhereInput {
  return {
    active: true,
    ...(query.ids && { id: { in: query.ids } }),
    ...(query.category && { categories: { some: { categoryId: query.category } } }),
    ...(query.occasion && { occasions: { some: { occasionId: query.occasion } } }),
    ...(query.flowerTypes?.length && {
      flowerTypes: { some: { flowerTypeId: { in: query.flowerTypes } } },
    }),
    ...(query.colors?.length && { colors: { some: { colorId: { in: query.colors } } } }),
    ...((query.minPrice !== undefined || query.maxPrice !== undefined) && {
      basePrice: { gte: query.minPrice, lte: query.maxPrice },
    }),
    ...(query.featured !== undefined && { featured: query.featured }),
    // Out-of-stock products are listed (with a "sold out" badge) unless asked otherwise.
    ...(query.inStock && { inStock: true }),
  };
}

/** Filtered, sorted, paginated products: the shop page and its filters. */
export async function listProducts(query: ProductListQuery): Promise<ProductList> {
  const where = productWhere(query);
  // Two separate queries: the count may differ from the page by a product edited in
  // between, which is harmless for a shop listing.
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: productOrder[query.sort],
      skip: query.offset,
      take: query.limit,
    }),
    prisma.product.count({ where }),
  ]);
  return { items: rows.map((row) => toProduct(row, query.locale)), total };
}

/**
 * One product by its slug in `locale`, with what its page shows. Throws 404.
 * A slug from another language (a link shared in French, the language
 * switcher) still finds the product; `slugs` then tells the storefront which
 * address to redirect to.
 */
export async function getProductDetail(slug: string, locale: Locale): Promise<ProductDetail> {
  const row =
    (await prisma.product.findFirst({
      where: { active: true, translations: { some: { locale, slug } } },
      include: productInclude,
    })) ??
    (await prisma.product.findFirst({
      where: { active: true, translations: { some: { slug } } },
      include: productInclude,
    }));
  if (!row) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'No product with this slug.');

  const product = toProduct(row, locale);
  const [addOns, categories, occasions] = await Promise.all([
    listAddOns(product.addOnIds),
    listCategories(locale, product.categoryIds),
    listOccasions(locale, product.occasionIds),
  ]);
  return {
    product,
    addOns,
    categories,
    occasions,
    slugs: toLocalized(row.translations, (t) => t.slug),
  };
}

// ─── Taxonomy and add-ons ───────────────────────────────────────────────────

type TaxonomyRow = {
  id: string;
  imageUrl: string;
  translations: {
    locale: Locale;
    name: string;
    slug: string;
    description: string;
    imageAlt: string;
  }[];
};

function toTaxonomy(row: TaxonomyRow, locale: Locale): Category & Occasion {
  return {
    id: row.id,
    slug: pickLocale(row.translations, locale, (t) => t.slug),
    name: toLocalized(row.translations, (t) => t.name),
    description: toLocalized(row.translations, (t) => t.description),
    image: { src: row.imageUrl, alt: toLocalized(row.translations, (t) => t.imageAlt) },
  };
}

/** All categories (or only `ids`), in display order. */
export async function listCategories(locale: Locale, ids?: string[]): Promise<Category[]> {
  const rows = await prisma.category.findMany({
    where: ids && { id: { in: ids } },
    include: { translations: true },
    orderBy: byOrder,
  });
  return rows.map((row) => toTaxonomy(row, locale));
}

/** All occasions (or only `ids`), in display order. */
export async function listOccasions(locale: Locale, ids?: string[]): Promise<Occasion[]> {
  const rows = await prisma.occasion.findMany({
    where: ids && { id: { in: ids } },
    include: { translations: true },
    orderBy: byOrder,
  });
  return rows.map((row) => toTaxonomy(row, locale));
}

export async function listFlowerTypes(): Promise<FlowerType[]> {
  const rows = await prisma.flowerType.findMany({
    include: { translations: true },
    orderBy: byOrder,
  });
  return rows.map((row) => ({ id: row.id, name: toLocalized(row.translations, (t) => t.name) }));
}

export async function listColors(): Promise<Color[]> {
  const rows = await prisma.color.findMany({ include: { translations: true }, orderBy: byOrder });
  return rows.map((row) => ({
    id: row.id,
    name: toLocalized(row.translations, (t) => t.name),
    swatch: row.swatch,
  }));
}

/** Active add-ons (or only `ids`), in display order. */
export async function listAddOns(ids?: string[]): Promise<AddOn[]> {
  const rows = await prisma.addOn.findMany({
    where: { active: true, ...(ids && { id: { in: ids } }) },
    include: { translations: true },
    orderBy: byOrder,
  });
  return rows.map((row) => ({
    id: row.id,
    name: toLocalized(row.translations, (t) => t.name),
    description: toLocalized(row.translations, (t) => t.description),
    price: { amount: row.price, currency: row.currency },
    image: { src: row.imageUrl, alt: toLocalized(row.translations, (t) => t.imageAlt) },
  }));
}

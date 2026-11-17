import {
  productInputSchema,
  variantSizes,
  type AdminProduct,
  type ProductInput,
  type VariantSize,
} from '@wildbloom/shared';
import type { Locale } from '@/i18n/locales';
import { formatMoneyInput, parseMoneyInput } from '../moneyInput';

/*
 * The product form's state and its conversion to the API's input. Kept out of
 * the component so the rules (prices typed in MAD, error paths, sizes) can be
 * unit tested.
 */

export const formLocales = ['fr', 'en'] as const satisfies readonly Locale[];
type FormLocale = (typeof formLocales)[number];

export type TranslationValues = {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
};

export type VariantValues = {
  enabled: boolean;
  /** As typed, in the currency's main unit ("450" or "450,50"). */
  price: string;
  details: Record<FormLocale, string>;
};

export type ImageValues = { url: string; alt: Record<string, string> };

export type ProductFormValues = {
  translations: Record<FormLocale, TranslationValues>;
  variants: Record<VariantSize, VariantValues>;
  images: ImageValues[];
  addOnIds: string[];
  categoryIds: string[];
  occasionIds: string[];
  flowerTypeIds: string[];
  colorIds: string[];
  tags: string[];
  inStock: boolean;
  featured: boolean;
  active: boolean;
  /** As typed. */
  sortOrder: string;
};

/** Validation messages, keyed by field path ("translations.fr.name", "variants.classic.price"…). */
export type FieldErrors = Record<string, FieldErrorKey>;

/** Keys under admin.products.fieldErrors. */
export const fieldErrorKeys = [
  'required',
  'tooLong',
  'slug',
  'slugTaken',
  'price',
  'pricePositive',
  'tooLarge',
  'variantRequired',
  'variantDuplicate',
  'url',
  'imageRequired',
  'tooMany',
  'sortOrder',
  'invalid',
] as const;
export type FieldErrorKey = (typeof fieldErrorKeys)[number];

const emptyTranslation: TranslationValues = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  seoTitle: '',
  seoDescription: '',
};

/** A new product: Classic size only, in stock, visible. */
export function emptyProductValues(): ProductFormValues {
  return {
    translations: { fr: { ...emptyTranslation }, en: { ...emptyTranslation } },
    variants: Object.fromEntries(
      variantSizes.map((size) => [
        size,
        { enabled: size === 'classic', price: '', details: { fr: '', en: '' } },
      ]),
    ) as Record<VariantSize, VariantValues>,
    images: [],
    addOnIds: [],
    categoryIds: [],
    occasionIds: [],
    flowerTypeIds: [],
    colorIds: [],
    tags: [],
    inStock: true,
    featured: false,
    active: true,
    sortOrder: '0',
  };
}

/** A saved product as form values, prices written for `locale` ("450,50" in French). */
export function productToValues(product: AdminProduct, locale: Locale): ProductFormValues {
  const values = emptyProductValues();
  for (const size of variantSizes) {
    const variant = product.variants.find((candidate) => candidate.size === size);
    values.variants[size] = variant
      ? {
          enabled: true,
          price: formatMoneyInput(variant.price, product.currency, locale),
          details: { fr: variant.details.fr, en: variant.details.en },
        }
      : { ...values.variants[size], enabled: false };
  }
  return {
    ...values,
    translations: {
      fr: { ...product.translations.fr },
      en: { ...product.translations.en },
    },
    images: product.images.map((image) => ({ url: image.url, alt: { ...image.alt } })),
    addOnIds: [...product.addOnIds],
    categoryIds: [...product.categoryIds],
    occasionIds: [...product.occasionIds],
    flowerTypeIds: [...product.flowerTypeIds],
    colorIds: [...product.colorIds],
    tags: [...product.tags],
    inStock: product.inStock,
    featured: product.featured,
    active: product.active,
    sortOrder: String(product.sortOrder),
  };
}

const knownKeys = new Set<string>(fieldErrorKeys);

/**
 * Form values → the API's input, checked with the same schema the API uses.
 * Returns the field errors instead when something is wrong.
 */
export function valuesToInput(
  values: ProductFormValues,
  currency: string,
): { input: ProductInput; errors?: undefined } | { input?: undefined; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const enabledSizes = variantSizes.filter((size) => values.variants[size].enabled);

  const variants = enabledSizes.map((size) => {
    const variant = values.variants[size];
    const price = parseMoneyInput(variant.price, currency);
    if (price === null)
      errors[`variants.${size}.price`] = variant.price.trim() ? 'price' : 'required';
    return { size, price: price ?? 0, details: variant.details };
  });

  const sortOrder = Number(values.sortOrder.trim() || '0');
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100_000) {
    errors.sortOrder = 'sortOrder';
  }

  const candidate = {
    translations: values.translations,
    variants,
    images: values.images.map((image) => ({
      url: image.url,
      alt: { fr: image.alt.fr ?? '', en: image.alt.en ?? '' },
    })),
    addOnIds: values.addOnIds,
    categoryIds: values.categoryIds,
    occasionIds: values.occasionIds,
    flowerTypeIds: values.flowerTypeIds,
    colorIds: values.colorIds,
    tags: values.tags,
    inStock: values.inStock,
    featured: values.featured,
    active: values.active,
    sortOrder: Number.isInteger(sortOrder) ? sortOrder : 0,
  };

  const result = productInputSchema.safeParse(candidate);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const path = [...issue.path];
      // Variants are checked as a list of the enabled sizes; report them by size.
      if (path[0] === 'variants' && typeof path[1] === 'number') {
        path[1] = enabledSizes[path[1]] ?? path[1];
      }
      const key = path.join('.');
      // A price that didn't parse already has its message.
      if (errors[key]) continue;
      errors[key] = knownKeys.has(issue.message) ? (issue.message as FieldErrorKey) : 'invalid';
    }
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { input: result.data! };
}

/** Errors for one language tab, to flag the tab. */
export function hasLocaleErrors(errors: FieldErrors, locale: FormLocale): boolean {
  return Object.keys(errors).some(
    (path) =>
      path.startsWith(`translations.${locale}.`) ||
      new RegExp(`^(variants\\.[a-z]+\\.details|images\\.\\d+\\.alt)\\.${locale}$`).test(path),
  );
}

/** Adds or removes an id from a list (checkbox groups). */
export function toggleId(list: string[], id: string, checked: boolean): string[] {
  if (checked) return list.includes(id) ? list : [...list, id];
  return list.filter((item) => item !== id);
}

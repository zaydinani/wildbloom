import {
  addOnInputSchema,
  taxonomyInputSchema,
  type AddOnInput,
  type AdminAddOn,
  type AdminTaxonomyItem,
  type TaxonomyInput,
} from '@wildbloom/shared';
import type { Locale } from '@/i18n/locales';
import { checkForm, type FormFieldErrors } from '../formErrors';
import { formatMoneyInput, parseMoneyInput } from '../moneyInput';

/*
 * Form state of categories, occasions and add-ons, and its conversion to the
 * API's input. The photo and its alt text per language are edited together in
 * the ImageUploader; the API keeps the alt text with the other translations.
 */

export const catalogLocales = ['fr', 'en'] as const;
type CatalogLocale = (typeof catalogLocales)[number];

export type CatalogImage = { url: string; alt: Record<string, string> };

export type TaxonomyFormValues = {
  translations: Record<CatalogLocale, { name: string; slug: string; description: string }>;
  /** Zero or one photo. */
  images: CatalogImage[];
  sortOrder: string;
};

export type AddOnFormValues = {
  translations: Record<CatalogLocale, { name: string; description: string }>;
  images: CatalogImage[];
  /** As typed, in the currency's main unit. */
  price: string;
  active: boolean;
  sortOrder: string;
};

export function emptyTaxonomyValues(): TaxonomyFormValues {
  const text = { name: '', slug: '', description: '' };
  return { translations: { fr: { ...text }, en: { ...text } }, images: [], sortOrder: '0' };
}

export function taxonomyToValues(item: AdminTaxonomyItem): TaxonomyFormValues {
  const text = (locale: CatalogLocale) => ({
    name: item.translations[locale].name,
    slug: item.translations[locale].slug,
    description: item.translations[locale].description,
  });
  return {
    translations: { fr: text('fr'), en: text('en') },
    images: [
      {
        url: item.imageUrl,
        alt: { fr: item.translations.fr.imageAlt, en: item.translations.en.imageAlt },
      },
    ],
    sortOrder: String(item.sortOrder),
  };
}

export function emptyAddOnValues(): AddOnFormValues {
  const text = { name: '', description: '' };
  return {
    translations: { fr: { ...text }, en: { ...text } },
    images: [],
    price: '',
    active: true,
    sortOrder: '0',
  };
}

export function addOnToValues(addOn: AdminAddOn, locale: Locale): AddOnFormValues {
  const text = (code: CatalogLocale) => ({
    name: addOn.translations[code].name,
    description: addOn.translations[code].description,
  });
  return {
    translations: { fr: text('fr'), en: text('en') },
    images: [
      {
        url: addOn.imageUrl,
        alt: { fr: addOn.translations.fr.imageAlt, en: addOn.translations.en.imageAlt },
      },
    ],
    price: formatMoneyInput(addOn.price, addOn.currency, locale),
    active: addOn.active,
    sortOrder: String(addOn.sortOrder),
  };
}

/** A whole number as typed, or NaN (the schema then reports it). */
const wholeNumber = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN);

/**
 * The API's error paths moved to where the form shows them: the alt text of
 * each language is under the photo, a missing photo is said as such.
 */
function photoErrors(errors: FormFieldErrors, hasImage: boolean): FormFieldErrors {
  const moved: FormFieldErrors = {};
  for (const [path, key] of Object.entries(errors)) {
    const alt = /^translations\.(fr|en)\.imageAlt$/.exec(path);
    if (alt) moved[`images.0.alt.${alt[1]}`] = key;
    else if (path === 'imageUrl') moved.images = hasImage ? key : 'imageRequired';
    else moved[path] = key;
  }
  return moved;
}

export function valuesToTaxonomyInput(
  values: TaxonomyFormValues,
): { input: TaxonomyInput; errors?: undefined } | { input?: undefined; errors: FormFieldErrors } {
  const image = values.images[0];
  const text = (locale: CatalogLocale) => ({
    ...values.translations[locale],
    imageAlt: image?.alt[locale] ?? '',
  });
  const result = checkForm(taxonomyInputSchema, {
    translations: { fr: text('fr'), en: text('en') },
    imageUrl: image?.url ?? '',
    sortOrder: wholeNumber(values.sortOrder),
  });
  return result.errors ? { errors: photoErrors(result.errors, Boolean(image)) } : result;
}

export function valuesToAddOnInput(
  values: AddOnFormValues,
  currency: string,
): { input: AddOnInput; errors?: undefined } | { input?: undefined; errors: FormFieldErrors } {
  const image = values.images[0];
  const text = (locale: CatalogLocale) => ({
    ...values.translations[locale],
    imageAlt: image?.alt[locale] ?? '',
  });
  const price = parseMoneyInput(values.price, currency);
  const result = checkForm(addOnInputSchema, {
    translations: { fr: text('fr'), en: text('en') },
    price: price ?? 0,
    imageUrl: image?.url ?? '',
    active: values.active,
    sortOrder: wholeNumber(values.sortOrder),
  });
  const errors: FormFieldErrors = result.errors ? photoErrors(result.errors, Boolean(image)) : {};
  // A price that isn't a number says so, rather than "must be above zero".
  if (price === null) errors.price = values.price.trim() ? 'price' : 'required';
  if (Object.keys(errors).length > 0) return { errors };
  return { input: result.input! };
}

/** Errors in one language tab, to flag it. */
export function catalogLocaleHasErrors(errors: FormFieldErrors, locale: CatalogLocale): boolean {
  return Object.keys(errors).some((path) => path.startsWith(`translations.${locale}.`));
}

/** The uploader's alt-text errors ("0.fr"), from the form's. */
export function uploaderAltErrors(
  errors: FormFieldErrors,
  message: (key: FormFieldErrors[string]) => string,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors)
      .filter(([path]) => /^images\.\d+\.alt\./.test(path))
      .map(([path, key]) => [path.replace(/^images\.|alt\./g, ''), message(key)]),
  );
}

import type {
  AddOn,
  Category,
  Color,
  FlowerType,
  Occasion,
  PublicSettings,
} from '@wildbloom/shared';
import type { Locale } from '@/i18n/locales';
import { adminServerGet } from '@/lib/admin-api/server';
import { formatMoney } from '@/lib/format/money';
import type { ProductFormProps } from './ProductForm';

/**
 * What the product form offers (categories, occasions, flowers, colours,
 * add-ons) and the shop currency, read from the API's public endpoints so the
 * dashboard always shows the database, whatever the storefront's data source.
 */
export async function loadProductOptions(
  locale: Locale,
): Promise<{ options: ProductFormProps['options']; currency: string }> {
  const list = <T>(path: string) =>
    adminServerGet<{ items: T[] }>(`${path}?locale=${locale}`).then((data) => data.items);
  const [categories, occasions, flowerTypes, colors, addOns, settings] = await Promise.all([
    list<Category>('/categories'),
    list<Occasion>('/occasions'),
    list<FlowerType>('/flower-types'),
    list<Color>('/colors'),
    list<AddOn>('/add-ons'),
    adminServerGet<PublicSettings>('/settings'),
  ]);
  const named = (items: { id: string; name: Record<Locale, string> }[]) =>
    items.map((item) => ({ id: item.id, name: item.name[locale] }));
  return {
    currency: settings.currency,
    options: {
      categories: named(categories),
      occasions: named(occasions),
      flowerTypes: named(flowerTypes),
      colors: named(colors),
      addOns: addOns.map((addOn) => ({
        id: addOn.id,
        name: addOn.name[locale],
        price: formatMoney(addOn.price, locale),
      })),
    },
  };
}

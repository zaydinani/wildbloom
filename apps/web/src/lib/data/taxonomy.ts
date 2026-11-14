import { dataSource } from '@/config/dataSource';
import { fetchAddOns, fetchCategories, fetchColors, fetchFlowerTypes, fetchOccasions } from './api';
import { addOns, categories, colors, flowerTypes, occasions } from './catalogue';
import type { AddOn, Category, Color, FlowerType, Occasion } from './types';

const fromSource = <T>(mock: T[], api: () => Promise<T[]>) =>
  dataSource === 'mock' ? Promise.resolve(mock) : api();

export async function getCategories(): Promise<Category[]> {
  return fromSource(categories, fetchCategories);
}

export async function getOccasions(): Promise<Occasion[]> {
  return fromSource(occasions, fetchOccasions);
}

export async function getOccasionBySlug(slug: string): Promise<Occasion | null> {
  return (await getOccasions()).find((occasion) => occasion.slug === slug) ?? null;
}

export async function getFlowerTypes(): Promise<FlowerType[]> {
  return fromSource(flowerTypes, fetchFlowerTypes);
}

export async function getColors(): Promise<Color[]> {
  return fromSource(colors, fetchColors);
}

/** Add-ons on sale. */
export async function getAddOns(): Promise<AddOn[]> {
  return fromSource(addOns, fetchAddOns);
}

/** Add-ons in the order of `ids` (unknown or inactive ids are skipped). */
export async function getAddOnsByIds(ids: string[]): Promise<AddOn[]> {
  const all = await getAddOns();
  return ids.flatMap((id) => all.find((addOn) => addOn.id === id) ?? []);
}

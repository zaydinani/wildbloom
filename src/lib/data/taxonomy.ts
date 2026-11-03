import { addOns } from '@/data/addOns';
import { categories } from '@/data/categories';
import { occasions } from '@/data/occasions';
import { colors, flowerTypes } from '@/data/taxonomy';
import type { AddOn, Category, Color, FlowerType, Occasion } from './types';

export async function getCategories(): Promise<Category[]> {
  return categories;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  return categories.find((category) => category.slug === slug) ?? null;
}

export async function getOccasions(): Promise<Occasion[]> {
  return occasions;
}

export async function getOccasionBySlug(slug: string): Promise<Occasion | null> {
  return occasions.find((occasion) => occasion.slug === slug) ?? null;
}

export async function getFlowerTypes(): Promise<FlowerType[]> {
  return flowerTypes;
}

export async function getColors(): Promise<Color[]> {
  return colors;
}

export async function getAddOns(): Promise<AddOn[]> {
  return addOns;
}

/** Add-ons in the order of `ids` (unknown ids are skipped). */
export async function getAddOnsByIds(ids: string[]): Promise<AddOn[]> {
  return ids.flatMap((id) => addOns.find((addOn) => addOn.id === id) ?? []);
}

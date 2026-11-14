import type { Color, FlowerType } from '@/lib/data/types';

export const flowerTypes: FlowerType[] = [
  { id: 'roses', name: { fr: 'Roses', en: 'Roses' } },
  { id: 'pivoines', name: { fr: 'Pivoines', en: 'Peonies' } },
  { id: 'tulipes', name: { fr: 'Tulipes', en: 'Tulips' } },
  { id: 'tournesols', name: { fr: 'Tournesols', en: 'Sunflowers' } },
  { id: 'hortensias', name: { fr: 'Hortensias', en: 'Hydrangeas' } },
  { id: 'lys', name: { fr: 'Lys', en: 'Lilies' } },
  { id: 'callas', name: { fr: 'Callas', en: 'Calla lilies' } },
  { id: 'renoncules', name: { fr: 'Renoncules', en: 'Ranunculus' } },
  { id: 'marguerites', name: { fr: 'Marguerites', en: 'Daisies' } },
  { id: 'eucalyptus', name: { fr: 'Eucalyptus', en: 'Eucalyptus' } },
];

export const colors: Color[] = [
  { id: 'rouge', name: { fr: 'Rouge', en: 'Red' }, swatch: '#b8322f' },
  { id: 'rose', name: { fr: 'Rose', en: 'Pink' }, swatch: '#e59bb0' },
  { id: 'blanc', name: { fr: 'Blanc', en: 'White' }, swatch: '#f7f3ee' },
  { id: 'jaune', name: { fr: 'Jaune', en: 'Yellow' }, swatch: '#f2c94c' },
  { id: 'orange', name: { fr: 'Orange', en: 'Orange' }, swatch: '#e8894a' },
  { id: 'bleu', name: { fr: 'Bleu', en: 'Blue' }, swatch: '#5a7bc4' },
  { id: 'vert', name: { fr: 'Vert', en: 'Green' }, swatch: '#6f8f5f' },
  {
    id: 'mixte',
    name: { fr: 'Multicolore', en: 'Mixed' },
    swatch: 'conic-gradient(#e59bb0, #f2c94c, #e8894a, #b8322f, #e59bb0)',
  },
];

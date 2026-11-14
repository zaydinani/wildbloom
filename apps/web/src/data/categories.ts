import type { Category } from '@/lib/data/types';
import { unsplash } from './images';

export const categories: Category[] = [
  {
    id: 'bouquets',
    slug: 'bouquets',
    name: { fr: 'Bouquets', en: 'Bouquets' },
    description: {
      fr: 'Des bouquets frais composés chaque matin, du plus champêtre au plus raffiné.',
      en: 'Fresh bouquets arranged every morning, from wild and loose to refined.',
    },
    image: {
      src: unsplash('1563241527-3004b7be0ffd'),
      alt: {
        fr: 'Bouquet de fleurs blanches et roses emballé dans du papier kraft',
        en: 'Bouquet of white and pink flowers wrapped in kraft paper',
      },
    },
  },
  {
    id: 'roses',
    slug: 'roses',
    name: { fr: 'Roses', en: 'Roses' },
    description: {
      fr: 'La rose sous toutes ses formes : rouge passion, rose poudré, blanche ou solitaire.',
      en: 'Roses in every form: passionate red, powder pink, white or a single stem.',
    },
    image: {
      src: unsplash('1496062031456-07b8f162a322'),
      alt: { fr: 'Rose rouge épanouie', en: 'A red rose in full bloom' },
    },
  },
  {
    id: 'plantes',
    slug: 'plantes',
    name: { fr: 'Plantes', en: 'Plants' },
    description: {
      fr: "Plantes d'intérieur faciles à vivre, livrées dans leur pot.",
      en: 'Easy-going houseplants, delivered in their pot.',
    },
    image: {
      src: unsplash('1525498128493-380d1990a112'),
      alt: { fr: 'Feuilles de monstera', en: 'Monstera leaves' },
    },
  },
  {
    id: 'compositions',
    slug: 'compositions',
    name: { fr: 'Compositions', en: 'Arrangements' },
    description: {
      fr: 'Compositions florales prêtes à poser, sans vase à prévoir.',
      en: 'Ready-to-display flower arrangements, no vase needed.',
    },
    image: {
      src: unsplash('1526047932273-341f2a7631f9'),
      alt: {
        fr: 'Mains tenant une composition florale en forme de cœur',
        en: 'Hands holding a heart-shaped flower arrangement',
      },
    },
  },
  {
    id: 'mariage',
    slug: 'mariage',
    name: { fr: 'Mariage', en: 'Wedding' },
    description: {
      fr: 'Bouquets de mariée, centres de table et décoration florale pour le grand jour.',
      en: 'Bridal bouquets, centrepieces and floral decoration for the big day.',
    },
    image: {
      src: unsplash('1519225421980-715cb0215aed'),
      alt: {
        fr: 'Table de mariage décorée de fleurs blanches',
        en: 'Wedding table decorated with white flowers',
      },
    },
  },
  {
    id: 'deuil',
    slug: 'deuil',
    name: { fr: 'Deuil', en: 'Sympathy' },
    description: {
      fr: 'Gerbes et bouquets sobres pour accompagner les moments difficiles.',
      en: 'Understated sprays and bouquets to offer comfort in difficult times.',
    },
    image: {
      src: unsplash('1508784411316-02b8cd4d3a3a'),
      alt: { fr: 'Marguerite blanche sur fond sombre', en: 'White daisy on a dark background' },
    },
  },
];

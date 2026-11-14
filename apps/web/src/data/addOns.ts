import { minorUnits } from '@/config/money';
import type { AddOn } from '@/lib/data/types';
import { unsplash } from './images';

// Prices in centimes: 12000 = 120 MAD.
export const addOns: AddOn[] = [
  {
    id: 'vase',
    name: { fr: 'Vase en verre', en: 'Glass vase' },
    description: {
      fr: 'Un vase élégant, adapté à la taille du bouquet.',
      en: 'An elegant vase, sized to fit the bouquet.',
    },
    price: minorUnits(12000),
    image: {
      src: unsplash('1518895949257-7621c3c786d7'),
      alt: { fr: 'Rose dans un vase en verre', en: 'Rose in a glass vase' },
    },
  },
  {
    id: 'chocolats',
    name: { fr: 'Boîte de chocolats', en: 'Box of chocolates' },
    description: {
      fr: 'Assortiment de chocolats artisanaux, 12 pièces.',
      en: 'Assortment of 12 artisan chocolates.',
    },
    price: minorUnits(9000),
    image: {
      src: unsplash('1511381939415-e44015466834'),
      alt: { fr: 'Morceaux de chocolat noir', en: 'Pieces of dark chocolate' },
    },
  },
  {
    id: 'ballon',
    name: { fr: 'Ballon festif', en: 'Celebration balloon' },
    description: {
      fr: 'Ballon gonflé à l’hélium, attaché au bouquet.',
      en: 'Helium balloon tied to the bouquet.',
    },
    price: minorUnits(6000),
    image: {
      src: unsplash('1530103862676-de8c9debad1d'),
      alt: { fr: 'Ballons colorés', en: 'Colourful balloons' },
    },
  },
  {
    id: 'carte',
    name: { fr: 'Carte de vœux premium', en: 'Premium greeting card' },
    description: {
      fr: 'Carte illustrée sur papier épais, votre message écrit à la main.',
      en: 'Illustrated card on thick paper, your message hand-written.',
    },
    price: minorUnits(3000),
    image: {
      src: unsplash('1513201099705-a9746e1e201f'),
      alt: { fr: 'Cadeau noué d’un ruban rose', en: 'Gift tied with a pink ribbon' },
    },
  },
];

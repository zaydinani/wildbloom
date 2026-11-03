import type { Occasion } from '@/lib/data/types';
import { unsplash } from './images';

export const occasions: Occasion[] = [
  {
    id: 'anniversaire',
    slug: 'anniversaire',
    name: { fr: 'Anniversaire', en: 'Birthday' },
    description: {
      fr: 'Des couleurs joyeuses pour souhaiter un bel anniversaire.',
      en: 'Joyful colours to wish someone a happy birthday.',
    },
    image: {
      src: unsplash('1533616688419-b7a585564566'),
      alt: {
        fr: 'Bouquet coloré de roses orange et roses dans un vase',
        en: 'Colourful bouquet of orange and pink roses in a vase',
      },
    },
  },
  {
    id: 'amour',
    slug: 'amour',
    name: { fr: 'Amour & Fiançailles', en: 'Love & Anniversary' },
    description: {
      fr: 'Roses rouges et bouquets romantiques pour dire je t’aime.',
      en: 'Red roses and romantic bouquets to say I love you.',
    },
    image: {
      src: unsplash('1559563362-c667ba5f5480'),
      alt: { fr: 'Rose rouge sur fond sombre', en: 'Red rose on a dark background' },
    },
  },
  {
    id: 'mariage',
    slug: 'mariage',
    name: { fr: 'Mariage', en: 'Wedding' },
    description: {
      fr: 'Bouquets de mariée et décorations pour un jour inoubliable.',
      en: 'Bridal bouquets and decorations for an unforgettable day.',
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
    id: 'condoleances',
    slug: 'condoleances',
    name: { fr: 'Condoléances', en: 'Sympathy' },
    description: {
      fr: 'Des fleurs sobres et délicates pour exprimer votre soutien.',
      en: 'Gentle, understated flowers to express your support.',
    },
    image: {
      src: unsplash('1502977249166-824b3a8a4d6d'),
      alt: { fr: 'Lys rose délicat', en: 'A delicate pink lily' },
    },
  },
  {
    id: 'merci',
    slug: 'merci',
    name: { fr: 'Merci', en: 'Thank you' },
    description: {
      fr: 'Un bouquet pour remercier, plus parlant que mille mots.',
      en: 'A bouquet to say thank you, better than a thousand words.',
    },
    image: {
      src: unsplash('1567696153798-9111f9cd3d0d'),
      alt: {
        fr: 'Main tendant un petit bouquet champêtre',
        en: 'A hand offering a small country-style bouquet',
      },
    },
  },
  {
    id: 'naissance',
    slug: 'naissance',
    name: { fr: 'Naissance', en: 'New baby' },
    description: {
      fr: 'Des tons doux pour célébrer l’arrivée d’un bébé.',
      en: 'Soft tones to celebrate a new arrival.',
    },
    image: {
      src: unsplash('1561181286-d3fee7d55364'),
      alt: { fr: 'Tulipes roses dans un vase', en: 'Pink tulips in a vase' },
    },
  },
  {
    id: 'bon-retablissement',
    slug: 'bon-retablissement',
    name: { fr: 'Bon rétablissement', en: 'Get well' },
    description: {
      fr: 'Un rayon de soleil pour souhaiter un prompt rétablissement.',
      en: 'A ray of sunshine to wish a speedy recovery.',
    },
    image: {
      src: unsplash('1455659817273-f96807779a8a'),
      alt: { fr: 'Bouquet de tournesols', en: 'Bunch of sunflowers' },
    },
  },
];

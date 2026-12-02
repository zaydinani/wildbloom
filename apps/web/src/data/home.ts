import type { HomeContent } from '@/lib/data/types';
import { unsplash } from './images';

// Home page imagery and which collections are highlighted. Text lives in messages/*.json.
export const homeContent: HomeContent = {
  // Flowers on a pure white background (or transparent PNGs): the hero shows them cut out.
  hero: {
    image: {
      src: unsplash('1617176756162-447320192d98'),
      alt: {
        fr: 'Bouquet de tulipes roses dans un papier à pois',
        en: 'Bunch of pink tulips in polka-dot paper',
      },
    },
    secondaryImage: {
      src: unsplash('1535850836387-0f9dfce30846'),
      alt: {
        fr: 'Petit bouquet de roses pâles et de fleurs orangées',
        en: 'Small posy of pale roses and orange flowers',
      },
    },
  },
  featuredCategoryIds: ['bouquets', 'roses', 'plantes'],
  flowerOfTheMoment: {
    image: {
      src: unsplash('1527061011665-3652c757a4d4'),
      alt: { fr: 'Pivoine rose épanouie', en: 'Pink peony in full bloom' },
    },
    flowerTypeId: 'pivoines',
  },
  story: {
    image: {
      src: unsplash('1487530811176-3780de880c2d'),
      alt: {
        fr: 'Bouquet généreux de roses et de fleurs de saison',
        en: 'Generous bouquet of roses and seasonal flowers',
      },
    },
    // Add your own film here (an .mp4 link) to show the play button.
  },
  instagram: {
    handle: 'wildbloom.tanger',
    images: [
      {
        src: unsplash('1561181286-d3fee7d55364'),
        alt: { fr: 'Bouquet de roses roses', en: 'Bouquet of pink roses' },
      },
      {
        src: unsplash('1519225421980-715cb0215aed'),
        alt: { fr: 'Bouquet de fleurs de saison', en: 'Seasonal flower bouquet' },
      },
      {
        src: unsplash('1455659817273-f96807779a8a'),
        alt: { fr: 'Fleurs fraîches sur une table', en: 'Fresh flowers on a table' },
      },
      {
        src: unsplash('1496062031456-07b8f162a322'),
        alt: { fr: 'Pivoines dans un vase', en: 'Peonies in a vase' },
      },
      {
        src: unsplash('1494972308805-463bc619d34e'),
        alt: { fr: 'Composition florale colorée', en: 'Colourful flower arrangement' },
      },
      {
        src: unsplash('1582794543139-8ac9cb0f7b11'),
        alt: { fr: 'Roses blanches et roses', en: 'White and pink roses' },
      },
    ],
  },
};

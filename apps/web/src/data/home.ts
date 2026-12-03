import type { HomeContent } from '@/lib/data/types';
import { unsplash } from './images';

// Home page imagery and which collections are highlighted. Text lives in messages/*.json.
export const homeContent: HomeContent = {
  // Three cut-out flowers (transparent WebP in public/images/hero): the daisy in the
  // middle, the yellow flower and the peony slide out to either side as the page loads.
  hero: {
    image: {
      src: '/images/hero/daisy.webp',
      alt: { fr: 'Marguerite blanche au cœur jaune', en: 'White daisy with a yellow heart' },
    },
    startImage: {
      src: '/images/hero/yellow-flower.webp',
      alt: { fr: 'Fleur jaune et orangée', en: 'Yellow and orange flower' },
    },
    endImage: {
      src: '/images/hero/pink-peony.webp',
      alt: { fr: 'Pivoine rose épanouie', en: 'Pink peony in full bloom' },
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

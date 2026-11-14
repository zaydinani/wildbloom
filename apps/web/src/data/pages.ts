import type { AboutContent } from '@/lib/data/types';
import { unsplash } from './images';

// Imagery of the About page. Text lives in messages/*.json under "about".
export const aboutContent: AboutContent = {
  storyImage: {
    src: unsplash('1487530811176-3780de880c2d'),
    alt: {
      fr: 'Bouquet généreux de roses et fleurs de saison',
      en: 'Generous bouquet of roses and seasonal flowers',
    },
  },
  studioImage: {
    src: unsplash('1416879595882-3373a0480b5b'),
    alt: {
      fr: 'Outils de jardinage et terreau à l’atelier',
      en: 'Gardening tools and soil in the studio',
    },
  },
};

import type { HomeContent } from '@/lib/data/types';
import { unsplash } from './images';

// Home page imagery and which collections are highlighted. Text lives in messages/*.json.
export const homeContent: HomeContent = {
  hero: {
    image: {
      src: unsplash('1563241527-3004b7be0ffd'),
      alt: {
        fr: 'Bouquet de fleurs blanches et roses emballé dans du papier kraft',
        en: 'Bouquet of white and pink flowers wrapped in kraft paper',
      },
    },
    secondaryImage: {
      src: unsplash('1527061011665-3652c757a4d4'),
      alt: { fr: 'Pivoine rose épanouie', en: 'Pink peony in bloom' },
    },
  },
  featuredCategoryIds: ['bouquets', 'roses', 'plantes', 'mariage'],
};

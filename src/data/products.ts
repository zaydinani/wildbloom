import { minorUnits } from '@/config/money';
import type { Money } from '@/config/types';
import type { Localized } from '@/i18n/locales';
import type { Product, ProductVariant } from '@/lib/data/types';
import { minMoney } from '@/lib/money';
import { unsplash } from './images';

/** MAD → centimes. */
const mad = (amount: number): Money => minorUnits(Math.round(amount * 100));

/** Classic / Deluxe / Grand variants from three MAD prices. */
function sizes(
  [classic, deluxe, grand]: [number, number, number],
  details?: [Localized, Localized, Localized],
): ProductVariant[] {
  return [
    { id: 'classic', price: mad(classic), details: details?.[0] },
    { id: 'deluxe', price: mad(deluxe), details: details?.[1] },
    { id: 'grand', price: mad(grand), details: details?.[2] },
  ];
}

/** A single variant: no size picker on the product page. */
const single = (price: number): ProductVariant[] => [{ id: 'classic', price: mad(price) }];

const allAddOns = ['vase', 'chocolats', 'ballon', 'carte'];

type ProductInput = Omit<Product, 'price'>;

// `price` is derived from the cheapest variant so it can never drift.
const withPrice = (product: ProductInput): Product => ({
  ...product,
  price: minMoney(product.variants.map((variant) => variant.price)),
});

const productInputs: ProductInput[] = [
  {
    id: 'p-001',
    slug: 'jardin-d-ete',
    name: { fr: 'Jardin d’Été', en: 'Summer Garden' },
    shortDescription: {
      fr: 'Un bouquet généreux aux tons pêche et corail, comme un jardin en plein été.',
      en: 'A generous bouquet in peach and coral tones, like a garden in midsummer.',
    },
    description: {
      fr: 'Roses de jardin, renoncules et feuillages de saison se mêlent dans ce bouquet lumineux. Composé à la main le matin même dans notre atelier, il est livré prêt à mettre en vase, avec une fiche d’entretien.',
      en: 'Garden roses, ranunculus and seasonal foliage come together in this luminous bouquet. Hand-arranged the same morning in our studio, it arrives ready for the vase, with a care card.',
    },
    images: [
      {
        src: unsplash('1533616688419-b7a585564566'),
        alt: {
          fr: 'Bouquet Jardin d’Été, roses orange et roses dans un vase',
          en: 'Summer Garden bouquet, orange and pink roses in a vase',
        },
      },
      {
        src: unsplash('1487530811176-3780de880c2d'),
        alt: { fr: 'Détail du bouquet Jardin d’Été', en: 'Close-up of the Summer Garden bouquet' },
      },
    ],
    variants: sizes([350, 450, 600]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['anniversaire', 'merci'],
    flowerTypeIds: ['roses', 'renoncules'],
    colorIds: ['orange', 'rose', 'mixte'],
    tags: ['bestseller'],
    inStock: true,
    featured: true,
    createdAt: '2026-03-02',
  },
  {
    id: 'p-002',
    slug: 'poudre-de-rose',
    name: { fr: 'Poudre de Rose', en: 'Powder Pink' },
    shortDescription: {
      fr: 'Douceur poudrée de roses et pivoines, emballée dans du papier kraft.',
      en: 'Powdery softness of roses and peonies, wrapped in kraft paper.',
    },
    description: {
      fr: 'Un bouquet tout en délicatesse : roses blanches, pivoines rose pâle et gypsophile. Idéal pour une naissance, un anniversaire ou simplement pour faire plaisir.',
      en: 'A bouquet full of delicacy: white roses, pale pink peonies and baby’s breath. Perfect for a new baby, a birthday or simply to make someone smile.',
    },
    images: [
      {
        src: unsplash('1563241527-3004b7be0ffd'),
        alt: {
          fr: 'Bouquet Poudre de Rose emballé dans du papier kraft',
          en: 'Powder Pink bouquet wrapped in kraft paper',
        },
      },
      {
        src: unsplash('1591886960571-74d43a9d4166'),
        alt: { fr: 'Roses pêche et roses dans un vase', en: 'Peach and pink roses in a vase' },
      },
    ],
    variants: sizes([390, 490, 650]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['naissance', 'anniversaire', 'amour'],
    flowerTypeIds: ['roses', 'pivoines'],
    colorIds: ['rose', 'blanc'],
    tags: ['new'],
    inStock: true,
    featured: true,
    createdAt: '2026-09-18',
  },
  {
    id: 'p-003',
    slug: 'passion-roses-rouges',
    name: { fr: 'Passion — Roses rouges', en: 'Passion — Red Roses' },
    shortDescription: {
      fr: 'Le grand classique de l’amour : des roses rouges aux longues tiges.',
      en: 'The great classic of love: long-stemmed red roses.',
    },
    description: {
      fr: 'Des roses rouges sélectionnées pour leur tête généreuse et leur tenue, simplement accompagnées de feuillage. Un message clair et intemporel.',
      en: 'Red roses chosen for their generous heads and long vase life, simply paired with foliage. A clear, timeless message.',
    },
    images: [
      {
        src: unsplash('1496062031456-07b8f162a322'),
        alt: { fr: 'Rose rouge épanouie', en: 'Red rose in full bloom' },
      },
      {
        src: unsplash('1494972308805-463bc619d34e'),
        alt: { fr: 'Multitude de roses rouges', en: 'A mass of red roses' },
      },
    ],
    variants: sizes(
      [300, 450, 750],
      [
        { fr: '12 roses', en: '12 roses' },
        { fr: '24 roses', en: '24 roses' },
        { fr: '50 roses', en: '50 roses' },
      ],
    ),
    addOnIds: allAddOns,
    categoryIds: ['roses'],
    occasionIds: ['amour'],
    flowerTypeIds: ['roses'],
    colorIds: ['rouge'],
    tags: ['bestseller'],
    inStock: true,
    featured: true,
    createdAt: '2025-12-01',
  },
  {
    id: 'p-004',
    slug: 'tulipes-de-printemps',
    name: { fr: 'Tulipes de Printemps', en: 'Spring Tulips' },
    shortDescription: {
      fr: 'Une botte de tulipes roses, fraîche et pleine de légèreté.',
      en: 'A bunch of pink tulips, fresh and light-hearted.',
    },
    description: {
      fr: 'Les tulipes continuent de s’ouvrir et de grandir dans le vase : un bouquet vivant qui évolue de jour en jour.',
      en: 'Tulips keep opening and growing in the vase: a living bouquet that changes day by day.',
    },
    images: [
      {
        src: unsplash('1561181286-d3fee7d55364'),
        alt: { fr: 'Tulipes roses dans un vase', en: 'Pink tulips in a vase' },
      },
      {
        src: unsplash('1520763185298-1b434c919102'),
        alt: { fr: 'Tulipe rose en gros plan', en: 'Close-up of a pink tulip' },
      },
    ],
    variants: sizes(
      [250, 350, 480],
      [
        { fr: '15 tulipes', en: '15 tulips' },
        { fr: '25 tulipes', en: '25 tulips' },
        { fr: '40 tulipes', en: '40 tulips' },
      ],
    ),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['anniversaire', 'merci', 'bon-retablissement', 'naissance'],
    flowerTypeIds: ['tulipes'],
    colorIds: ['rose'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-02-14',
  },
  {
    id: 'p-005',
    slug: 'reverie-de-pivoines',
    name: { fr: 'Rêverie de Pivoines', en: 'Peony Reverie' },
    shortDescription: {
      fr: 'Des pivoines rose tendre, la fleur la plus romantique de la saison.',
      en: 'Soft pink peonies, the most romantic flower of the season.',
    },
    description: {
      fr: 'Gonflées de pétales, nos pivoines sont livrées en bouton pour s’épanouir chez vous. Disponibles en saison, d’avril à juin principalement.',
      en: 'Full of petals, our peonies arrive in bud to bloom at home. Available in season, mainly April to June.',
    },
    images: [
      {
        src: unsplash('1527061011665-3652c757a4d4'),
        alt: { fr: 'Pivoine rose épanouie', en: 'Pink peony in bloom' },
      },
      {
        src: unsplash('1582794543139-8ac9cb0f7b11'),
        alt: { fr: 'Bouquet serré de pivoines roses', en: 'Tight bunch of pink peonies' },
      },
    ],
    variants: sizes([450, 600, 850]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['amour', 'mariage', 'anniversaire'],
    flowerTypeIds: ['pivoines'],
    colorIds: ['rose'],
    tags: ['seasonal'],
    inStock: true,
    featured: true,
    createdAt: '2026-04-10',
  },
  {
    id: 'p-006',
    slug: 'coeur-en-fleurs',
    name: { fr: 'Cœur en Fleurs', en: 'Heart of Flowers' },
    shortDescription: {
      fr: 'Une composition en forme de cœur, éclatante de couleurs.',
      en: 'A heart-shaped arrangement bursting with colour.',
    },
    description: {
      fr: 'Piquée sur mousse florale, cette composition se pose telle quelle, sans vase. Il suffit d’ajouter un peu d’eau tous les deux jours.',
      en: 'Set in floral foam, this arrangement is displayed as is, no vase needed. Just add a little water every other day.',
    },
    images: [
      {
        src: unsplash('1526047932273-341f2a7631f9'),
        alt: {
          fr: 'Mains tenant une composition florale en forme de cœur',
          en: 'Hands holding a heart-shaped flower arrangement',
        },
      },
    ],
    variants: sizes([550, 750, 950]),
    addOnIds: ['chocolats', 'ballon', 'carte'],
    categoryIds: ['compositions'],
    occasionIds: ['amour', 'anniversaire'],
    flowerTypeIds: ['roses'],
    colorIds: ['mixte', 'rose'],
    tags: [],
    inStock: true,
    featured: true,
    createdAt: '2026-01-28',
  },
  {
    id: 'p-007',
    slug: 'rayon-de-soleil',
    name: { fr: 'Rayon de Soleil', en: 'Ray of Sunshine' },
    shortDescription: {
      fr: 'Des tournesols éclatants pour illuminer la journée.',
      en: 'Bright sunflowers to light up the day.',
    },
    description: {
      fr: 'Impossible de ne pas sourire face à ces tournesols. Parfait pour souhaiter un bon rétablissement ou dire merci.',
      en: 'Impossible not to smile at these sunflowers. Perfect to wish a speedy recovery or to say thank you.',
    },
    images: [
      {
        src: unsplash('1455659817273-f96807779a8a'),
        alt: { fr: 'Bouquet de tournesols', en: 'Bunch of sunflowers' },
      },
      {
        src: unsplash('1470509037663-253afd7f0f51'),
        alt: { fr: 'Tournesol en gros plan', en: 'Close-up of a sunflower' },
      },
    ],
    variants: sizes([280, 380, 520]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['bon-retablissement', 'merci', 'anniversaire'],
    flowerTypeIds: ['tournesols'],
    colorIds: ['jaune'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-06-21',
  },
  {
    id: 'p-008',
    slug: 'hortensias-d-azur',
    name: { fr: 'Hortensias d’Azur', en: 'Azure Hydrangeas' },
    shortDescription: {
      fr: 'Des têtes d’hortensias bleus, généreuses et graphiques.',
      en: 'Generous, graphic heads of blue hydrangea.',
    },
    description: {
      fr: 'Le bleu profond de l’hortensia, en bouquet monochrome. Une touche fraîche et élégante pour un intérieur ou un événement.',
      en: 'The deep blue of hydrangea in a monochrome bouquet. A fresh, elegant touch for a home or an event.',
    },
    images: [
      {
        src: unsplash('1471696035578-3d8c78d99684'),
        alt: { fr: 'Hortensias bleus', en: 'Blue hydrangeas' },
      },
    ],
    variants: sizes([320, 420, 560]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['merci', 'anniversaire'],
    flowerTypeIds: ['hortensias'],
    colorIds: ['bleu'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-05-05',
  },
  {
    id: 'p-009',
    slug: 'elegance-des-lys',
    name: { fr: 'Élégance des Lys', en: 'Lily Elegance' },
    shortDescription: {
      fr: 'Des lys parfumés, pour un geste noble et sincère.',
      en: 'Fragrant lilies for a gracious, heartfelt gesture.',
    },
    description: {
      fr: 'Livrés en bouton, les lys s’ouvrent en quelques jours et embaument toute la pièce. Les étamines sont retirées pour éviter les taches.',
      en: 'Delivered in bud, the lilies open within a few days and perfume the whole room. Stamens are removed to prevent stains.',
    },
    images: [
      {
        src: unsplash('1502977249166-824b3a8a4d6d'),
        alt: { fr: 'Lys rose épanoui', en: 'Pink lily in bloom' },
      },
    ],
    variants: sizes([340, 440, 590]),
    addOnIds: ['vase', 'carte'],
    categoryIds: ['bouquets', 'deuil'],
    occasionIds: ['condoleances', 'merci'],
    flowerTypeIds: ['lys'],
    colorIds: ['rose', 'blanc'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2025-11-12',
  },
  {
    id: 'p-010',
    slug: 'callas-poudrees',
    name: { fr: 'Callas Poudrées', en: 'Blush Callas' },
    shortDescription: {
      fr: 'La ligne épurée des callas, en rose tendre.',
      en: 'The clean lines of calla lilies, in soft pink.',
    },
    description: {
      fr: 'Sobres et sculpturales, les callas se prêtent aussi bien à un bouquet de mariée qu’à une déclaration discrète.',
      en: 'Understated and sculptural, callas suit a bridal bouquet as well as a quiet declaration.',
    },
    images: [
      {
        src: unsplash('1469259943454-aa100abba749'),
        alt: { fr: 'Callas roses et leur feuillage', en: 'Pink calla lilies with foliage' },
      },
    ],
    variants: sizes([380, 480, 640]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets', 'mariage'],
    occasionIds: ['mariage', 'amour'],
    flowerTypeIds: ['callas'],
    colorIds: ['rose'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-07-08',
  },
  {
    id: 'p-011',
    slug: 'rose-solitaire',
    name: { fr: 'Rose Solitaire', en: 'Single Rose' },
    shortDescription: {
      fr: 'Une seule rose, dans un soliflore en verre.',
      en: 'A single rose in a glass bud vase.',
    },
    description: {
      fr: 'Parfois, une seule fleur suffit. Une rose rose d’exception, livrée dans son soliflore.',
      en: 'Sometimes one flower is enough. An exceptional pink rose, delivered in its bud vase.',
    },
    images: [
      {
        src: unsplash('1518895949257-7621c3c786d7'),
        alt: { fr: 'Rose rose dans un soliflore', en: 'Pink rose in a bud vase' },
      },
    ],
    variants: single(150),
    addOnIds: ['chocolats', 'carte'],
    categoryIds: ['roses'],
    occasionIds: ['amour', 'merci'],
    flowerTypeIds: ['roses'],
    colorIds: ['rose'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-08-30',
  },
  {
    id: 'p-012',
    slug: 'flamboyant',
    name: { fr: 'Flamboyant', en: 'Flamboyant' },
    shortDescription: {
      fr: 'Rouges profonds et orangés, un bouquet intense et chaleureux.',
      en: 'Deep reds and oranges, an intense and warm bouquet.',
    },
    description: {
      fr: 'Roses, renoncules et feuillages sombres composent ce bouquet au caractère affirmé, pour ceux qui aiment les couleurs franches.',
      en: 'Roses, ranunculus and dark foliage make up this bold bouquet, for those who love strong colours.',
    },
    images: [
      {
        src: unsplash('1457089328109-e5d9bd499191'),
        alt: {
          fr: 'Bouquet de roses rouges et orange sur fond sombre',
          en: 'Bouquet of red and orange roses on a dark background',
        },
      },
    ],
    variants: sizes([420, 560, 750]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['anniversaire', 'amour'],
    flowerTypeIds: ['roses', 'renoncules'],
    colorIds: ['rouge', 'orange'],
    tags: [],
    inStock: false,
    featured: false,
    createdAt: '2026-02-03',
  },
  {
    id: 'p-013',
    slug: 'centre-de-table-mariage',
    name: { fr: 'Centre de Table Mariage', en: 'Wedding Centrepiece' },
    shortDescription: {
      fr: 'Composition basse et aérienne pour les tables de réception.',
      en: 'Low, airy arrangement for reception tables.',
    },
    description: {
      fr: 'Pensé pour laisser les invités se voir et se parler, ce centre de table se décline dans vos couleurs. Contactez-nous pour les commandes de plus de 10 pièces.',
      en: 'Designed so guests can see and talk to each other, this centrepiece comes in your colours. Contact us for orders of more than 10 pieces.',
    },
    images: [
      {
        src: unsplash('1519225421980-715cb0215aed'),
        alt: {
          fr: 'Table de mariage décorée de fleurs blanches',
          en: 'Wedding table decorated with white flowers',
        },
      },
    ],
    variants: sizes([600, 850, 1200]),
    addOnIds: [],
    categoryIds: ['mariage', 'compositions'],
    occasionIds: ['mariage'],
    flowerTypeIds: ['roses', 'eucalyptus'],
    colorIds: ['blanc'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-04-22',
  },
  {
    id: 'p-014',
    slug: 'bouquet-de-mariee',
    name: { fr: 'Bouquet de Mariée Blanc Poudré', en: 'Blush & White Bridal Bouquet' },
    shortDescription: {
      fr: 'Roses blanches et rose pâle, noué d’un ruban de soie.',
      en: 'White and pale pink roses, tied with a silk ribbon.',
    },
    description: {
      fr: 'Un bouquet de mariée rond et romantique, monté à la main et noué d’un ruban de soie. Boutonnière assortie offerte.',
      en: 'A round, romantic bridal bouquet, hand-tied with a silk ribbon. Matching buttonhole included.',
    },
    images: [
      {
        src: unsplash('1597826368522-9f4cb5a6ba48'),
        alt: { fr: 'Rose blanche et rose', en: 'A white and pink rose' },
      },
      {
        src: unsplash('1591886960571-74d43a9d4166'),
        alt: { fr: 'Roses pêche et roses dans un vase', en: 'Peach and pink roses in a vase' },
      },
    ],
    variants: sizes([900, 1200, 1600]),
    addOnIds: [],
    categoryIds: ['mariage', 'roses'],
    occasionIds: ['mariage'],
    flowerTypeIds: ['roses'],
    colorIds: ['blanc', 'rose'],
    tags: [],
    inStock: true,
    featured: true,
    createdAt: '2026-05-15',
  },
  {
    id: 'p-015',
    slug: 'gerbe-serenite',
    name: { fr: 'Gerbe Sérénité', en: 'Serenity Spray' },
    shortDescription: {
      fr: 'Une gerbe blanche et apaisante pour rendre hommage.',
      en: 'A calm white spray to pay tribute.',
    },
    description: {
      fr: 'Fleurs blanches et feuillages argentés, dans une composition sobre. Nous pouvons livrer directement au lieu de la cérémonie.',
      en: 'White flowers and silvery foliage in an understated arrangement. We can deliver directly to the ceremony.',
    },
    images: [
      {
        src: unsplash('1508784411316-02b8cd4d3a3a'),
        alt: { fr: 'Marguerite blanche sur fond sombre', en: 'White daisy on a dark background' },
      },
    ],
    variants: sizes([500, 750, 1000]),
    addOnIds: ['carte'],
    categoryIds: ['deuil'],
    occasionIds: ['condoleances'],
    flowerTypeIds: ['marguerites', 'eucalyptus'],
    colorIds: ['blanc'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2025-10-30',
  },
  {
    id: 'p-016',
    slug: 'anthurium-rouge',
    name: { fr: 'Anthurium Rouge', en: 'Red Anthurium' },
    shortDescription: {
      fr: 'Une plante fleurie qui dure des mois.',
      en: 'A flowering plant that lasts for months.',
    },
    description: {
      fr: 'L’anthurium aime la lumière indirecte et un arrosage modéré. Ses fleurs laquées durent plusieurs semaines.',
      en: 'Anthurium likes indirect light and moderate watering. Its glossy flowers last for weeks.',
    },
    images: [
      {
        src: unsplash('1567748157439-651aca2ff064'),
        alt: { fr: 'Anthurium aux fleurs rouges', en: 'Anthurium with red flowers' },
      },
    ],
    variants: [
      { id: 'classic', price: mad(290), details: { fr: 'Pot Ø 14 cm', en: '14 cm pot' } },
      { id: 'deluxe', price: mad(420), details: { fr: 'Pot Ø 19 cm', en: '19 cm pot' } },
    ],
    addOnIds: ['chocolats', 'carte'],
    categoryIds: ['plantes'],
    occasionIds: ['merci', 'bon-retablissement'],
    flowerTypeIds: [],
    colorIds: ['rouge', 'vert'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-03-19',
  },
  {
    id: 'p-017',
    slug: 'monstera-deliciosa',
    name: { fr: 'Monstera Deliciosa', en: 'Monstera Deliciosa' },
    shortDescription: {
      fr: 'La plante tropicale incontournable, facile à vivre.',
      en: 'The essential, easy-going tropical plant.',
    },
    description: {
      fr: 'Avec ses grandes feuilles découpées, le monstera apporte une touche de jungle à n’importe quelle pièce. Arrosage une fois par semaine.',
      en: 'With its large split leaves, the monstera brings a touch of jungle to any room. Water once a week.',
    },
    images: [
      {
        src: unsplash('1525498128493-380d1990a112'),
        alt: { fr: 'Feuilles de monstera', en: 'Monstera leaves' },
      },
    ],
    variants: [
      { id: 'classic', price: mad(350), details: { fr: 'Hauteur 60 cm', en: '60 cm tall' } },
      { id: 'grand', price: mad(520), details: { fr: 'Hauteur 100 cm', en: '100 cm tall' } },
    ],
    addOnIds: ['carte'],
    categoryIds: ['plantes'],
    occasionIds: ['naissance', 'merci'],
    flowerTypeIds: [],
    colorIds: ['vert'],
    tags: ['bestseller'],
    inStock: true,
    featured: false,
    createdAt: '2026-01-09',
  },
  {
    id: 'p-018',
    slug: 'succulente-menthe',
    name: { fr: 'Succulente en Pot Menthe', en: 'Succulent in Mint Pot' },
    shortDescription: {
      fr: 'Une petite succulente graphique, presque sans entretien.',
      en: 'A small graphic succulent, almost no care needed.',
    },
    description: {
      fr: 'Le cadeau idéal pour un bureau : un arrosage toutes les deux semaines suffit.',
      en: 'The ideal desk gift: watering every two weeks is enough.',
    },
    images: [
      {
        src: unsplash('1485955900006-10f4d324d411'),
        alt: {
          fr: 'Succulente dans un pot couleur menthe',
          en: 'Succulent in a mint-coloured pot',
        },
      },
    ],
    variants: single(120),
    addOnIds: ['carte'],
    categoryIds: ['plantes'],
    occasionIds: ['merci', 'anniversaire'],
    flowerTypeIds: [],
    colorIds: ['vert'],
    tags: [],
    inStock: true,
    featured: false,
    createdAt: '2026-07-27',
  },
  {
    id: 'p-019',
    slug: 'cactus-fleuri',
    name: { fr: 'Cactus Fleuri', en: 'Flowering Cactus' },
    shortDescription: {
      fr: 'Un cactus surmonté d’une fleur rose, dans un pot blanc.',
      en: 'A cactus topped with a pink flower, in a white pot.',
    },
    description: {
      fr: 'Petit, joyeux et résistant : la plante parfaite pour souhaiter un bon rétablissement.',
      en: 'Small, cheerful and hardy: the perfect plant to wish someone well.',
    },
    images: [
      {
        src: unsplash('1509937528035-ad76254b0356'),
        alt: {
          fr: 'Cactus à fleur rose en pot blanc',
          en: 'Cactus with a pink flower in a white pot',
        },
      },
    ],
    variants: single(140),
    addOnIds: ['carte'],
    categoryIds: ['plantes'],
    occasionIds: ['bon-retablissement', 'anniversaire'],
    flowerTypeIds: [],
    colorIds: ['rose', 'vert'],
    tags: ['new'],
    inStock: true,
    featured: false,
    createdAt: '2026-09-02',
  },
  {
    id: 'p-020',
    slug: 'petit-champetre',
    name: { fr: 'Petit Champêtre', en: 'Little Wildflower' },
    shortDescription: {
      fr: 'Un petit bouquet bohème, tournesol et fleurs séchées.',
      en: 'A small boho bouquet, sunflower and dried flowers.',
    },
    description: {
      fr: 'Un bouquet à offrir sans occasion, juste pour le plaisir. Les fleurs séchées le font durer longtemps.',
      en: 'A bouquet to give for no reason, just for the joy of it. The dried flowers make it last.',
    },
    images: [
      {
        src: unsplash('1567696153798-9111f9cd3d0d'),
        alt: {
          fr: 'Main tendant un petit bouquet champêtre',
          en: 'A hand offering a small country-style bouquet',
        },
      },
    ],
    variants: sizes([200, 300, 400]),
    addOnIds: allAddOns,
    categoryIds: ['bouquets'],
    occasionIds: ['merci', 'anniversaire'],
    flowerTypeIds: ['tournesols', 'eucalyptus'],
    colorIds: ['jaune', 'mixte'],
    tags: ['new'],
    inStock: true,
    featured: false,
    createdAt: '2026-10-01',
  },
];

export const products: Product[] = productInputs.map(withPrice);

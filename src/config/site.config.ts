import { currencyCode, minorUnits } from './money';
import type { SiteConfig } from './types';

/**
 * Everything specific to one shop lives here: brand, contact, location,
 * delivery rules. Change the city, zones or fees here and the whole site
 * (pages, SEO, JSON-LD, checkout) follows.
 *
 * Demo values below are placeholders for a shop in Tangier, Morocco.
 */
export const siteConfig: SiteConfig = {
  name: 'Wildbloom',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',

  logo: {
    text: 'Wildbloom',
    image: null,
  },

  contact: {
    phone: '+212 6 00 00 00 00',
    email: 'bonjour@wildbloom.example',
    whatsapp: '212600000000',
  },

  location: {
    city: { fr: 'Tanger', en: 'Tangier' },
    region: { fr: 'Tanger-Tétouan-Al Hoceïma', en: 'Tangier-Tetouan-Al Hoceima' },
    country: { fr: 'Maroc', en: 'Morocco' },
    countryCode: 'MA',
    streetAddress: '12 Boulevard Pasteur',
    postalCode: '90000',
    geo: { latitude: 35.7806, longitude: -5.8137 },
    // Optional: paste a Google Maps "Share → Embed a map" URL to show your exact business pin.
    // Left null, a map centred on `geo` is used.
    mapEmbedUrl: null,
    // Local phone numbers accepted for the delivery recipient (spaces, dots and dashes are ignored).
    // Morocco: 06/07/05 + 8 digits, or +212 / 00212 instead of the 0.
    localPhonePattern: '^(?:\\+212|00212|0)[5-7]\\d{8}$',
  },

  timeZone: 'Africa/Casablanca',

  hours: [
    { days: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], opens: '09:00', closes: '20:00' },
    { days: ['Su'], opens: '10:00', closes: '14:00' },
  ],

  currency: {
    code: currencyCode,
  },

  delivery: {
    sameDayCutoff: '14:00',
    maxDaysAhead: 14,
    // Minimum time needed to prepare an order: a slot starting sooner is not offered.
    leadTimeMinutes: 90,
    // Days without delivery (e.g. ['Su']).
    closedDays: [],
    freeDeliveryThreshold: null,
    timeSlots: [
      { id: 'morning', start: '09:00', end: '12:00' },
      { id: 'afternoon', start: '12:00', end: '16:00' },
      { id: 'evening', start: '16:00', end: '20:00' },
    ],
    // Fees are in centimes: 2000 = 20 MAD.
    zones: [
      {
        id: 'centre-ville',
        name: { fr: 'Centre-ville', en: 'City centre' },
        fee: minorUnits(2000),
      },
      { id: 'marshan', name: { fr: 'Marshan', en: 'Marshan' }, fee: minorUnits(2500) },
      { id: 'iberia', name: { fr: 'Iberia', en: 'Iberia' }, fee: minorUnits(2500) },
      { id: 'malabata', name: { fr: 'Malabata', en: 'Malabata' }, fee: minorUnits(3000) },
      { id: 'boukhalef', name: { fr: 'Boukhalef', en: 'Boukhalef' }, fee: minorUnits(4000) },
    ],
  },

  social: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    tiktok: 'https://tiktok.com/',
  },
};

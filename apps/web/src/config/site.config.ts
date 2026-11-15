import { currencyCode, minorUnits } from './money';
import type { SiteConfig } from './types';

/**
 * Everything specific to one shop lives here: brand, contact, location,
 * delivery rules. Change the city or the delivery fee here and the whole site
 * (pages, SEO, JSON-LD, checkout) follows.
 *
 * Demo values below are placeholders for a shop in Tangier, Morocco.
 */
// Shared by the address and the delivery area, so the two can't drift apart.
const city = { fr: 'Tanger', en: 'Tangier' };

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
    city,
    region: { fr: 'Tanger-Tétouan-Al Hoceïma', en: 'Tangier-Tetouan-Al Hoceima' },
    country: { fr: 'Maroc', en: 'Morocco' },
    countryCode: 'MA',
    callingCode: '212',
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
    // Delivery covers the whole city at one price. Amounts are in centimes: 3000 = 30 MAD.
    city,
    fee: minorUnits(3000),
    // Free delivery from 500 MAD. Set to null to always charge the fee.
    freeAbove: minorUnits(50000),
    timeSlots: [
      { id: 'morning', start: '09:00', end: '12:00' },
      { id: 'afternoon', start: '12:00', end: '16:00' },
      { id: 'evening', start: '16:00', end: '20:00' },
    ],
  },

  social: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    tiktok: 'https://tiktok.com/',
  },
};

import type { Localized } from '@/i18n/locales';

/**
 * A price: integer minor units (centimes) plus its ISO 4217 currency.
 * { amount: 45000, currency: 'MAD' } is 450.00 MAD. Avoids float rounding in totals.
 */
export type Money = { amount: number; currency: string };

/** "HH:mm", 24-hour clock, in the shop's time zone. */
export type TimeOfDay = `${number}:${number}`;

export type Weekday = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';

export interface OpeningHours {
  days: Weekday[];
  opens: TimeOfDay;
  closes: TimeOfDay;
}

export interface DeliveryTimeSlot {
  id: string;
  start: TimeOfDay;
  end: TimeOfDay;
}

export interface SiteConfig {
  name: string;
  /** Public URL, used for canonical links, sitemap and JSON-LD. */
  url: string;
  logo: {
    /** Wordmark shown next to the icon. */
    text: string;
    /** Optional image logo in /public. When set, it replaces the SVG icon. */
    image: string | null;
  };
  contact: {
    phone: string;
    email: string;
    /** International format, digits only (used for wa.me links). */
    whatsapp: string;
  };
  location: {
    city: Localized;
    /** Region / province. */
    region: Localized;
    country: Localized;
    /** ISO 3166-1 alpha-2 code. */
    countryCode: string;
    streetAddress: string;
    postalCode: string;
    geo: { latitude: number; longitude: number };
    /** Custom map embed URL; null = map centred on `geo`. */
    mapEmbedUrl: string | null;
    /** Regex (as a string) for local phone numbers, used to validate the recipient's phone. */
    localPhonePattern: string;
  };
  /** IANA time zone the shop operates in. Delivery cutoffs are computed in this zone. */
  timeZone: string;
  hours: OpeningHours[];
  currency: {
    /** ISO 4217 code. */
    code: string;
  };
  delivery: {
    /** Orders placed before this time can be delivered the same day. */
    sameDayCutoff: TimeOfDay;
    /** How far ahead customers can pick a delivery date. */
    maxDaysAhead: number;
    /** Preparation time: today's slots starting sooner than this are hidden. */
    leadTimeMinutes: number;
    /** Weekdays without delivery. */
    closedDays: Weekday[];
    /** The city delivered to, everywhere in it. Used in all delivery copy. */
    city: Localized;
    /** One fee for any address in the city. `minorUnits(0)` makes delivery always free. */
    fee: Money;
    /** Orders of this amount or more are delivered free. `null` disables it. */
    freeAbove: Money | null;
    timeSlots: DeliveryTimeSlot[];
  };
  social: Partial<Record<'instagram' | 'facebook' | 'tiktok' | 'pinterest', string>>;
}

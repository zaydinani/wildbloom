import type { DeliverySettings, Localized, TimeOfDay, Weekday } from '@wildbloom/shared';

export type { DeliveryTimeSlot, Money, TimeOfDay, Weekday } from '@wildbloom/shared';

export interface OpeningHours {
  days: Weekday[];
  opens: TimeOfDay;
  closes: TimeOfDay;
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
  delivery: DeliverySettings;
  social: Partial<Record<'instagram' | 'facebook' | 'tiktok' | 'pinterest', string>>;
}

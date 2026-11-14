import { z } from 'zod';
import {
  timeOfDaySchema,
  weekdaySchema,
  type DeliverySettings,
  type TimeOfDay,
  type Weekday,
} from './delivery';
import type { Localized } from './locale';
import type { DeliverySlot, IsoDate } from './schedule';

export interface OpeningHours {
  days: Weekday[];
  opens: TimeOfDay;
  closes: TimeOfDay;
}

export const openingHoursSchema = z.object({
  days: z.array(weekdaySchema).min(1),
  opens: timeOfDaySchema,
  closes: timeOfDaySchema,
}) satisfies z.ZodType<OpeningHours>;

/**
 * The shop settings anyone may read (GET /api/settings): what the storefront
 * shows and needs for checkout. Never anything only the dashboard should see.
 */
export interface PublicSettings {
  shopName: string;
  /** ISO 4217 code every price is in. */
  currency: string;
  /** IANA time zone; delivery cutoffs are computed in it. */
  timeZone: string;
  contact: {
    phone: string;
    email: string;
    /** International format, digits only (used for wa.me links). */
    whatsapp: string;
  };
  address: {
    streetAddress: string;
    postalCode: string;
    city: Localized;
  };
  /** Regex (as a string) for local phone numbers: the recipient's phone must match. */
  localPhonePattern: string;
  hours: OpeningHours[];
  /** Only active time slots, in display order. */
  delivery: DeliverySettings;
}

/** GET /api/delivery/slots: whether a date can be booked, and its time slots. */
export interface DeliveryAvailability {
  date: IsoDate;
  /** False outside the booking window, on a closed day, or today after the cutoff. */
  available: boolean;
  slots: DeliverySlot[];
}

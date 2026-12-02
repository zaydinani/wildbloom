import { z } from 'zod';
import { timeOfDaySchema, weekdaySchema, type TimeOfDay, type Weekday } from './delivery';
import { openingHoursSchema, type OpeningHours } from './store';
import type { Localized } from './locale';

/*
 * Delivery rules, time slots and shop details (OWNER only). Amounts are
 * integers in minor units. Messages are translation keys
 * (admin.settings.fieldErrors.<key>).
 */

const minutes = (time: string) => {
  const [hours, mins] = time.split(':').map(Number);
  return hours! * 60 + mins!;
};

/** True when `end` is after `start`; times that aren't HH:mm are left to their own check. */
const endsAfter = (start: string, end: string) => {
  const valid = /^\d{2}:\d{2}$/;
  return !valid.test(start) || !valid.test(end) || minutes(end) > minutes(start);
};

const amount = z
  .number({ error: 'amount' })
  .int('amount')
  .min(0, 'amount')
  .max(100_000_000, 'tooLarge');

export const deliveryRulesInputSchema = z.object({
  /** One fee for the whole city; 0 = always free. */
  fee: amount,
  /** Free from this subtotal; null = never free. */
  freeAbove: amount.nullable(),
  /** Orders placed before this can be delivered the same day. */
  sameDayCutoff: timeOfDaySchema,
  maxDaysAhead: z.number({ error: 'days' }).int('days').min(0, 'days').max(365, 'days'),
  leadTimeMinutes: z
    .number({ error: 'minutes' })
    .int('minutes')
    .min(0, 'minutes')
    .max(24 * 60, 'minutes'),
  closedDays: z
    .array(weekdaySchema)
    .max(6, 'allClosed')
    .refine((days) => new Set(days).size === days.length, 'invalid'),
});
export type DeliveryRulesInput = z.output<typeof deliveryRulesInputSchema>;

export const timeSlotInputSchema = z
  .object({
    /** Stable id used by the storefront and kept on orders ("morning"). */
    key: z
      .string()
      .trim()
      .min(1, 'required')
      .max(40, 'tooLong')
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slotKey'),
    startTime: timeOfDaySchema,
    endTime: timeOfDaySchema,
    active: z.boolean(),
  })
  .refine((slot) => endsAfter(slot.startTime, slot.endTime), {
    message: 'endAfterStart',
    path: ['endTime'],
  });
export type TimeSlotInput = z.output<typeof timeSlotInputSchema>;

export const timeSlotOrderSchema = z.object({
  ids: z
    .array(z.string().min(1))
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, 'invalid'),
});

export interface AdminTimeSlot {
  id: string;
  key: string;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  active: boolean;
  sortOrder: number;
}

export interface AdminDeliverySettings {
  currency: string;
  rules: {
    fee: number;
    freeAbove: number | null;
    sameDayCutoff: TimeOfDay;
    maxDaysAhead: number;
    leadTimeMinutes: number;
    closedDays: Weekday[];
  };
  /** Every slot, inactive ones too, in display order. */
  slots: AdminTimeSlot[];
}

const text = (max: number) => z.string().trim().min(1, 'required').max(max, 'tooLong');

export const storeSettingsInputSchema = z.object({
  shopName: text(80),
  city: z.object({ fr: text(80), en: text(80) }),
  streetAddress: text(200),
  postalCode: z.string().trim().max(20, 'tooLong'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s.-]{6,20}$/, 'phone'),
  /** International format, digits only, for wa.me links ("212600000000"). */
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\d{8,15}$/, 'whatsapp'),
  email: z.string().trim().toLowerCase().pipe(z.email('email')),
  /** Where new-order emails go. Empty: the contact email above. */
  orderEmail: z.union([
    // Empty or null (what GET returns when it's unset): no separate address.
    z.null(),
    z.literal('').transform(() => null),
    z.string().trim().toLowerCase().pipe(z.email('email')),
  ]),
  openingHours: z
    .array(
      openingHoursSchema.refine((hours) => endsAfter(hours.opens, hours.closes), {
        message: 'closesAfterOpens',
        path: ['closes'],
      }),
    )
    .max(14, 'tooMany'),
});
export type StoreSettingsInput = z.output<typeof storeSettingsInputSchema>;

export interface AdminStoreSettings {
  shopName: string;
  city: Localized;
  streetAddress: string;
  postalCode: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  /** Where new-order emails go; null = `email`. */
  orderEmail: string | null;
  openingHours: OpeningHours[];
}

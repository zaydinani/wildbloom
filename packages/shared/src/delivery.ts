import { z } from 'zod';
import { localizedSchema, type Localized } from './locale';
import { moneySchema, type Money } from './money';

/** "HH:mm", 24-hour clock, in the shop's time zone. */
export type TimeOfDay = `${number}:${number}`;

export type Weekday = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';

export interface DeliveryTimeSlot {
  id: string;
  start: TimeOfDay;
  end: TimeOfDay;
}

/** How the shop delivers: one fee for any address in the city, plus scheduling rules. */
export interface DeliverySettings {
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
  /** One fee for any address in the city. An amount of 0 makes delivery always free. */
  fee: Money;
  /** Orders of this amount or more are delivered free. `null` disables it. */
  freeAbove: Money | null;
  timeSlots: DeliveryTimeSlot[];
}

export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm, 24-hour.') as z.ZodType<TimeOfDay>;

export const weekdaySchema = z.enum(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);

export const deliveryTimeSlotSchema = z.object({
  id: z.string().min(1),
  start: timeOfDaySchema,
  end: timeOfDaySchema,
}) satisfies z.ZodType<DeliveryTimeSlot>;

export const deliverySettingsSchema = z.object({
  sameDayCutoff: timeOfDaySchema,
  maxDaysAhead: z.number().int().min(0),
  leadTimeMinutes: z.number().int().min(0),
  closedDays: z.array(weekdaySchema),
  city: localizedSchema,
  fee: moneySchema,
  freeAbove: moneySchema.nullable(),
  timeSlots: z.array(deliveryTimeSlotSchema).min(1),
}) satisfies z.ZodType<DeliverySettings>;

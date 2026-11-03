import { z } from 'zod';
import { siteConfig } from '@/config/site.config';
import { isValidDelivery, type ShopClock } from '@/features/delivery/schedule';

/*
 * Checkout validation. Error messages are translation keys under
 * "checkout.errors" (e.g. "phone" → checkout.errors.phone).
 */

export const GIFT_MESSAGE_MAX = 200;

const stripPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

const required = (min = 2, max = 120) =>
  z.string().trim().min(1, 'required').min(min, 'tooShort').max(max, 'tooLong');

/** Customer phone: any international number (the sender may be abroad). */
const anyPhone = z
  .string()
  .trim()
  .min(1, 'required')
  .transform(stripPhone)
  .pipe(z.string().regex(/^\+?\d{8,15}$/, 'phone'));

/** Recipient phone: a local number, per site.config. */
const localPhone = z
  .string()
  .trim()
  .min(1, 'required')
  .transform(stripPhone)
  .pipe(z.string().regex(new RegExp(siteConfig.location.localPhonePattern), 'localPhone'));

export const customerSchema = z.object({
  fullName: required(2, 80),
  phone: anyPhone,
  email: z.union([z.literal(''), z.email('email')]).optional(),
});

/** Delivery step. Needs the shop clock to check the date and slot are still bookable. */
export function deliverySchema(clock: ShopClock) {
  return z
    .object({
      zoneId: z
        .string()
        .refine((id) => siteConfig.delivery.zones.some((zone) => zone.id === id), 'zone'),
      date: z.string().min(1, 'date'),
      slotId: z.string().min(1, 'slot'),
      recipientName: required(2, 80),
      recipientPhone: localPhone,
      address: required(8, 200),
      instructions: z.string().trim().max(300, 'tooLong').optional(),
      giftMessage: z.string().trim().max(GIFT_MESSAGE_MAX, 'tooLong').optional(),
      anonymous: z.boolean(),
    })
    .superRefine((value, context) => {
      if (value.date && value.slotId && !isValidDelivery(value.date, value.slotId, clock)) {
        context.addIssue({ code: 'custom', path: ['slotId'], message: 'slotUnavailable' });
      }
    });
}

export const reviewSchema = z.object({
  acceptTerms: z.literal(true, 'terms'),
});

export type CustomerValues = z.input<typeof customerSchema>;
export type DeliveryValues = z.input<ReturnType<typeof deliverySchema>>;
export type ReviewValues = { acceptTerms: boolean };

/** Field → translation key of its first error. */
export type FieldErrors = Partial<Record<string, string>>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form');
    errors[field] ??= issue.message;
  }
  return errors;
}

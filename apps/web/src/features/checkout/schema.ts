import { deliveryDetailsSchema } from '@wildbloom/shared';
import { z } from 'zod';
import { siteConfig } from '@/config/site.config';
import { isValidDelivery, type ShopClock } from '@/lib/delivery/schedule';

/*
 * Checkout validation, built on the shared schemas. Error messages are translation
 * keys under "checkout.errors" (e.g. "phone" → checkout.errors.phone).
 */

export { customerSchema, GIFT_MESSAGE_MAX } from '@wildbloom/shared';

/** Delivery step. Needs the shop clock to check the date and slot are still bookable. */
export function deliverySchema(clock: ShopClock) {
  return deliveryDetailsSchema(siteConfig.location.localPhonePattern).superRefine(
    (value, context) => {
      if (
        value.date &&
        value.slotId &&
        !isValidDelivery(value.date, value.slotId, clock, siteConfig.delivery)
      ) {
        context.addIssue({ code: 'custom', path: ['slotId'], message: 'slotUnavailable' });
      }
    },
  );
}

export const reviewSchema = z.object({
  acceptTerms: z.literal(true, 'terms'),
});

export type DeliveryValues = z.input<ReturnType<typeof deliverySchema>>;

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

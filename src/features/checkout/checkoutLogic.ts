import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';
import { cartSubtotal, deliveryFee, findZone, orderTotal, type CartLine } from '@/lib/cart';
import { getDeliveryDays, getSlotsFor, type ShopClock } from '@/lib/delivery/schedule';
import type { OrderDraft } from '@/lib/orders';
import type { CheckoutForm } from './form';
import {
  customerSchema,
  deliverySchema,
  reviewSchema,
  toFieldErrors,
  type FieldErrors,
} from './schema';

/*
 * Checkout rules, free of React so they can be tested on their own.
 * useCheckout.ts holds the state and calls these.
 */

export const CHECKOUT_STEPS = ['customer', 'delivery', 'review'] as const;

/** First bookable slot of a date, or '' when none. */
function firstSlot(date: string, clock: ShopClock): string {
  return getSlotsFor(date, clock, siteConfig.delivery).find((slot) => slot.available)?.id ?? '';
}

/** The soonest bookable day and slot are preselected. */
export function initialForm(zoneId: string | undefined, clock: ShopClock): CheckoutForm {
  const date = getDeliveryDays(clock, siteConfig.delivery).find((day) => day.available)?.date ?? '';
  return {
    customer: { fullName: '', phone: '', email: '' },
    delivery: {
      zoneId: zoneId ?? '',
      date,
      slotId: date ? firstSlot(date, clock) : '',
      sendToSelf: false,
      recipientName: '',
      recipientPhone: '',
      address: '',
      instructions: '',
      giftMessage: '',
      anonymous: false,
    },
    acceptTerms: false,
  };
}

/** The slot to select after changing day: the same one if still bookable, else the first. */
export function slotForDate(date: string, currentSlotId: string, clock: ShopClock): string {
  const stillBookable = getSlotsFor(date, clock, siteConfig.delivery).some(
    (slot) => slot.id === currentSlotId && slot.available,
  );
  return stillBookable ? currentSlotId : firstSlot(date, clock);
}

/** Recipient values actually used (copied from the customer when sending to self). */
function deliveryInput(form: CheckoutForm) {
  const { delivery, customer } = form;
  return {
    ...delivery,
    recipientName: delivery.sendToSelf ? customer.fullName : delivery.recipientName,
    recipientPhone: delivery.sendToSelf ? customer.phone : delivery.recipientPhone,
  };
}

/** Field errors of one step (empty when valid). */
export function validateStep(form: CheckoutForm, step: number, clock: ShopClock): FieldErrors {
  const result =
    step === 0
      ? customerSchema.safeParse(form.customer)
      : step === 1
        ? deliverySchema(clock).safeParse(deliveryInput(form))
        : reviewSchema.safeParse({ acceptTerms: form.acceptTerms });
  if (result.success) return {};
  const errors = toFieldErrors(result.error);
  // Recipient fields are hidden when sending to self: report on the checkbox instead.
  if (step === 1 && form.delivery.sendToSelf && (errors.recipientPhone || errors.recipientName)) {
    errors.sendToSelf = errors.recipientPhone === 'localPhone' ? 'selfPhoneNotLocal' : 'required';
    delete errors.recipientName;
    delete errors.recipientPhone;
  }
  return errors;
}

/** The order to place. Throws if the form is invalid: validate every step first. */
export function buildOrderDraft(
  form: CheckoutForm,
  lines: CartLine[],
  clock: ShopClock,
  locale: Locale,
): OrderDraft {
  const customer = customerSchema.parse(form.customer);
  const delivery = deliverySchema(clock).parse(deliveryInput(form));
  const zone = findZone(siteConfig.delivery.zones, delivery.zoneId)!;
  const slot = siteConfig.delivery.timeSlots.find((candidate) => candidate.id === delivery.slotId)!;
  const subtotal = cartSubtotal(lines, siteConfig.currency.code);
  const fee = deliveryFee(siteConfig.delivery, zone.id, subtotal) ?? zone.fee;

  return {
    locale,
    customer: {
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email || undefined,
    },
    delivery: {
      zoneId: zone.id,
      zoneName: zone.name,
      date: delivery.date,
      slot: { id: slot.id, start: slot.start, end: slot.end },
      recipient: { name: delivery.recipientName, phone: delivery.recipientPhone },
      address: delivery.address,
      instructions: delivery.instructions || undefined,
      giftMessage: delivery.giftMessage || undefined,
      anonymous: delivery.anonymous,
    },
    lines,
    subtotal,
    deliveryFee: fee,
    total: orderTotal(subtotal, fee),
    paymentMethod: 'cod',
  };
}

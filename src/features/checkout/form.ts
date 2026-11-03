'use client';

import { useTranslations } from 'next-intl';
import type messages from '@/messages/fr.json';
import type { FieldErrors } from './schema';

/** Raw form values (strings as typed), across all checkout steps. */
export interface CheckoutForm {
  customer: { fullName: string; phone: string; email: string };
  delivery: {
    zoneId: string;
    date: string;
    slotId: string;
    /** The customer is also the recipient: recipient fields are copied from the customer step. */
    sendToSelf: boolean;
    recipientName: string;
    recipientPhone: string;
    address: string;
    instructions: string;
    giftMessage: string;
    anonymous: boolean;
  };
  acceptTerms: boolean;
}

export type CheckoutErrorKey = keyof (typeof messages)['checkout']['errors'];

/** Translated error for a field, or undefined. */
export function useFieldError(errors: FieldErrors) {
  const t = useTranslations('checkout.errors');
  return (field: string) => {
    const key = errors[field];
    return key ? t(key as CheckoutErrorKey) : undefined;
  };
}

/** DOM id of a checkout field, so validation can move focus to the first error. */
export const fieldId = (field: string) => `checkout-${field}`;

/** Focuses the first invalid field (by id, else the first input inside [data-field]). */
export function focusFirstError(fields: string[]) {
  for (const field of fields) {
    const element =
      document.getElementById(fieldId(field)) ??
      document.querySelector<HTMLElement>(`[data-field~="${field}"] input:not(:disabled)`);
    if (element) {
      element.focus();
      element.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
  }
}

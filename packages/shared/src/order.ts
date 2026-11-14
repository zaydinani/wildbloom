import { z } from 'zod';
import type { CartLine } from './cart';
import { MAX_LINE_QUANTITY } from './cart';
import { idSchema, variantSizeSchema } from './catalog';
import type { TimeOfDay } from './delivery';
import { localeSchema, type Locale } from './locale';
import { moneySchema, type Money } from './money';

/*
 * Checkout and order contracts. Validation messages are translation keys
 * (the storefront shows them from "checkout.errors.<key>").
 */

export const GIFT_MESSAGE_MAX = 200;

const stripPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

const requiredText = (min = 2, max = 120) =>
  z.string().trim().min(1, 'required').min(min, 'tooShort').max(max, 'tooLong');

/** Customer phone: any international number (the sender may be abroad). */
const anyPhone = z
  .string()
  .trim()
  .min(1, 'required')
  .transform(stripPhone)
  .pipe(z.string().regex(/^\+?\d{8,15}$/, 'phone'));

export const customerSchema = z.object({
  fullName: requiredText(2, 80),
  phone: anyPhone,
  email: z.union([z.literal(''), z.email('email')]).optional(),
});

/**
 * Delivery details. The recipient's phone must be local, and what counts as local
 * is a shop setting, hence the factory. Whether the date and slot are still
 * bookable depends on the clock, so callers add that check.
 */
export function deliveryDetailsSchema(localPhonePattern: string) {
  return z.object({
    date: z.string().min(1, 'date'),
    slotId: z.string().min(1, 'slot'),
    recipientName: requiredText(2, 80),
    recipientPhone: z
      .string()
      .trim()
      .min(1, 'required')
      .transform(stripPhone)
      .pipe(z.string().regex(new RegExp(localPhonePattern), 'localPhone')),
    address: requiredText(8, 200),
    instructions: z.string().trim().max(300, 'tooLong').optional(),
    giftMessage: z.string().trim().max(GIFT_MESSAGE_MAX, 'tooLong').optional(),
    anonymous: z.boolean(),
  });
}

/** Most lines one order can hold (a real cart is far below this). */
export const MAX_ORDER_LINES = 50;

/**
 * What a client sends to place an order. It carries no prices: the server
 * looks them up and computes every total itself. Unknown fields (a "price" a
 * tampered client adds) are dropped.
 */
export function orderInputSchema(localPhonePattern: string) {
  return z.object({
    locale: localeSchema,
    customer: customerSchema,
    delivery: deliveryDetailsSchema(localPhonePattern),
    lines: z
      .array(
        z.object({
          productId: idSchema,
          size: variantSizeSchema,
          addOnIds: z.array(idSchema).max(20),
          quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
        }),
      )
      .min(1)
      .max(MAX_ORDER_LINES),
    /**
     * The total the customer saw. Never used to charge: when it differs from the
     * server's total the order is refused with PRICE_CHANGED, so nobody pays a
     * price they weren't shown.
     */
    expectedTotal: moneySchema.optional(),
  });
}

/**
 * Sent in the `Idempotency-Key` header: one random key per checkout attempt
 * (e.g. crypto.randomUUID()). Sending the same key again returns the same order
 * instead of creating a second one (double clicks, retries after a timeout).
 */
export const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{16,100}$/, 'Use 16–100 letters, digits, dashes or underscores.');

/**
 * Why an order was refused. The storefront translates these codes
 * (checkout.errors.<code>); `details` says which product or line.
 */
export const orderErrorCodes = [
  /** A product is missing, inactive or out of stock. details: { productId } */
  'PRODUCT_UNAVAILABLE',
  /** The size doesn't exist for that product. details: { productId, size } */
  'VARIANT_UNAVAILABLE',
  /** An add-on is inactive or not offered with that product. details: { productId, addOnId } */
  'ADD_ON_UNAVAILABLE',
  /** Today's same-day cutoff has passed. */
  'CUTOFF_PASSED',
  /** The date can't be booked (past, too far ahead, or a closed day). */
  'DATE_UNAVAILABLE',
  /** The time slot is inactive, unknown, or starts too soon. */
  'SLOT_UNAVAILABLE',
  /** The total differs from `expectedTotal`. details: { total } */
  'PRICE_CHANGED',
  /** The idempotency key was already used for a different order. */
  'IDEMPOTENCY_KEY_REUSED',
] as const;
export type OrderErrorCode = (typeof orderErrorCodes)[number];

export type OrderInput = z.output<ReturnType<typeof orderInputSchema>>;

export type PaymentMethodId = 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface OrderCustomer {
  fullName: string;
  phone: string;
  email?: string;
}

export interface OrderDelivery {
  /** "YYYY-MM-DD", shop time zone. */
  date: string;
  slot: { id: string; start: TimeOfDay; end: TimeOfDay };
  recipient: { name: string; phone: string };
  address: string;
  instructions?: string;
  giftMessage?: string;
  /** Leave the sender's name off the card. */
  anonymous: boolean;
}

/** Everything needed to place an order, before it has a number. */
export interface OrderDraft {
  locale: Locale;
  customer: OrderCustomer;
  delivery: OrderDelivery;
  lines: CartLine[];
  subtotal: Money;
  deliveryFee: Money;
  total: Money;
  paymentMethod: PaymentMethodId;
}

export interface Order extends OrderDraft {
  /** Human-friendly reference, e.g. "WB-261030-7K3F". */
  number: string;
  /** ISO timestamp. */
  createdAt: string;
  paymentStatus: PaymentStatus;
}

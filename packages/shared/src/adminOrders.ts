import { z } from 'zod';
import { flagSchema } from './api';
import { idSchema, type VariantSize } from './catalog';
import type { Locale } from './locale';
import type { Money } from './money';
import { isoDateSchema, type IsoDate } from './schedule';

/*
 * Orders in the dashboard. The status rules live here so the API enforces
 * exactly the transitions the dashboard offers as buttons.
 */

export const orderStatuses = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

/** A status an order can move to (nothing ever goes back to PENDING). */
export type OrderStatusTarget = Exclude<OrderStatus, 'PENDING'>;

/** The normal path of an order, one step at a time. */
const nextInFlow: Record<OrderStatus, OrderStatusTarget | null> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
  DELIVERED: null,
  CANCELLED: null,
};

/** Statuses an order may move to: the next step, or CANCELLED until it is delivered. */
export function nextStatuses(status: OrderStatus): OrderStatusTarget[] {
  const next = nextInFlow[status];
  const cancellable = status !== 'DELIVERED' && status !== 'CANCELLED';
  return [...(next ? [next] : []), ...(cancellable ? (['CANCELLED'] as const) : [])];
}

export function canChangeStatus(from: OrderStatus, to: OrderStatus): boolean {
  return (nextStatuses(from) as OrderStatus[]).includes(to);
}

/** An empty query value (from a form) means "not set". */
const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

export const adminOrderSorts = ['createdAt', 'deliveryDate', 'total', 'number'] as const;
export type AdminOrderSort = (typeof adminOrderSorts)[number];

export const adminOrderListQuerySchema = z.object({
  status: optionalParam(z.enum(orderStatuses)),
  /** Order date range (shop time zone), inclusive. */
  from: optionalParam(isoDateSchema),
  to: optionalParam(isoDateSchema),
  deliveryDate: optionalParam(isoDateSchema),
  /** Only orders to deliver today (shop time zone). */
  today: optionalParam(flagSchema),
  /** Order number, customer name or phone, recipient phone. */
  q: optionalParam(z.string().trim().min(1).max(100)),
  sort: optionalParam(z.enum(adminOrderSorts)).transform((value) => value ?? 'createdAt'),
  dir: optionalParam(z.enum(['asc', 'desc'])).transform((value) => value ?? 'desc'),
  page: optionalParam(z.coerce.number().int().min(1)).transform((value) => value ?? 1),
  pageSize: optionalParam(z.coerce.number().int().min(1).max(100)).transform(
    (value) => value ?? 20,
  ),
});
export type AdminOrderListQuery = z.output<typeof adminOrderListQuerySchema>;

export const idParamsSchema = z.object({ id: idSchema });

export const orderStatusUpdateSchema = z.object({
  status: z.enum(orderStatuses),
  /** Optional reason or comment, kept in the status history. */
  note: optionalParam(z.string().trim().max(500, 'tooLong')),
});

export const orderNotesSchema = z.object({
  /** Internal notes, never shown to the customer. Empty clears them. */
  notes: z.string().trim().max(2000, 'tooLong'),
});

export interface AdminOrderListItem {
  id: string;
  number: string;
  status: OrderStatus;
  /** ISO timestamp. */
  createdAt: string;
  deliveryDate: IsoDate;
  timeSlot: { start: string; end: string };
  customer: { name: string; phone: string };
  recipientName: string;
  total: Money;
  /** Number of items (quantities added up). */
  itemCount: number;
}

export interface AdminOrderList {
  items: AdminOrderListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminOrderDetail {
  id: string;
  number: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  locale: Locale;
  paymentMethod: 'PAY_ON_DELIVERY';
  customer: { id: string; name: string; phone: string; email: string | null };
  recipient: { name: string; phone: string };
  address: string;
  deliveryInstructions: string | null;
  deliveryDate: IsoDate;
  timeSlot: { key: string; start: string; end: string };
  giftMessage: string | null;
  anonymous: boolean;
  items: {
    id: string;
    productId: string | null;
    productName: string;
    imageUrl: string | null;
    variantSize: VariantSize;
    variantLabel: string;
    unitPrice: Money;
    quantity: number;
    lineTotal: Money;
    addOns: { name: string; price: Money }[];
  }[];
  subtotal: Money;
  deliveryFee: Money;
  total: Money;
  notes: string | null;
  /** Oldest first. */
  history: {
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    note: string | null;
    createdAt: string;
    changedBy: { id: string; name: string } | null;
  }[];
}

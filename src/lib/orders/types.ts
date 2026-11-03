import type { Money, TimeOfDay } from '@/config/types';
import type { Locale, Localized } from '@/i18n/locales';
import type { CartLine } from '@/lib/cart';

export type PaymentMethodId = 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface OrderCustomer {
  fullName: string;
  phone: string;
  email?: string;
}

export interface OrderDelivery {
  zoneId: string;
  zoneName: Localized;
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

/**
 * Where orders go. The template ships a browser-only implementation; replace it
 * with one that POSTs to your API or writes to MongoDB, keeping this signature.
 */
export interface OrderRepository {
  create(draft: OrderDraft, paymentStatus: PaymentStatus): Promise<Order>;
  /** The order just placed in this browser session (for the confirmation page). */
  getLastOrder(): Order | null;
}

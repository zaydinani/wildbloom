import type { Order, OrderDraft, PaymentStatus } from '@wildbloom/shared';

export type {
  Order,
  OrderCustomer,
  OrderDelivery,
  OrderDraft,
  PaymentMethodId,
  PaymentStatus,
} from '@wildbloom/shared';

/**
 * Where orders go. The template ships a browser-only implementation; replace it
 * with one that POSTs to your API or writes to MongoDB, keeping this signature.
 */
export interface OrderRepository {
  create(draft: OrderDraft, paymentStatus: PaymentStatus): Promise<Order>;
  /** The order just placed in this browser session (for the confirmation page). */
  getLastOrder(): Order | null;
}

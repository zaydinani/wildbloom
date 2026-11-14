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
 * Where orders go in mock mode (DATA_SOURCE=mock): kept in this browser only.
 * In API mode the order is placed with submitOrder() and then remembered here
 * for the confirmation page.
 */
export interface OrderRepository {
  create(draft: OrderDraft, paymentStatus: PaymentStatus): Promise<Order>;
  /** Keeps an order placed elsewhere (the API) for the confirmation page. */
  remember(order: Order): void;
  /** The order just placed in this browser session (for the confirmation page). */
  getLastOrder(): Order | null;
}

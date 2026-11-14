import { sessionOrderRepository } from './sessionOrderRepository';
import type { OrderRepository } from './types';

/** Where orders are kept in this browser (all of them in mock mode, the last one in API mode). */
export const orderRepository: OrderRepository = sessionOrderRepository;

export { OrderFailedError, submitOrder, type OrderFailure } from './apiOrders';

export type * from './types';

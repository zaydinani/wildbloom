import { sessionOrderRepository } from './sessionOrderRepository';
import type { OrderRepository } from './types';

/** The active order repository. Swap this line for an API- or database-backed one. */
export const orderRepository: OrderRepository = sessionOrderRepository;

export type * from './types';

import type { Order } from '@wildbloom/shared';
import { logger } from '../lib/logger';

/**
 * Tells the shop a new order arrived. Today: one structured log line. Email or
 * WhatsApp can be plugged in here later without touching checkout.
 *
 * Never throws: a failed notification must not fail an order that is already saved.
 * The log carries no customer contact details or address (logs are often shipped elsewhere).
 */
export function notifyNewOrder(order: Order): void {
  try {
    logger.info(
      {
        event: 'order.created',
        orderNumber: order.number,
        total: order.total,
        deliveryDate: order.delivery.date,
        timeSlot: order.delivery.slot.id,
        items: order.lines.reduce((sum, line) => sum + line.quantity, 0),
        locale: order.locale,
      },
      'New order',
    );
  } catch {
    // Logging failed: nothing else to do.
  }
}

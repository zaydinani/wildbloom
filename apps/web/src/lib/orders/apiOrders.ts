import type { Order, OrderDraft, OrderErrorCode } from '@wildbloom/shared';

/*
 * Placing an order through the Wildbloom API (DATA_SOURCE=api). The browser
 * sends what the customer chose; the API looks up every price, computes the
 * totals and answers with the saved order.
 */

/** Why the API refused (a code the checkout translates), or why it couldn't be reached. */
export type OrderFailure = OrderErrorCode | 'RATE_LIMITED' | 'UNAVAILABLE';

export class OrderFailedError extends Error {
  constructor(
    readonly code: OrderFailure,
    /** True when the API answered: the same request will not succeed again as is. */
    readonly refused: boolean,
  ) {
    super(`Order failed: ${code}`);
    this.name = 'OrderFailedError';
  }
}

const refusalCodes = new Set<string>([
  'PRODUCT_UNAVAILABLE',
  'VARIANT_UNAVAILABLE',
  'ADD_ON_UNAVAILABLE',
  'CUTOFF_PASSED',
  'DATE_UNAVAILABLE',
  'SLOT_UNAVAILABLE',
  'PRICE_CHANGED',
  'IDEMPOTENCY_KEY_REUSED',
  'RATE_LIMITED',
]);

/** The API's order input: choices only. `expectedTotal` lets it refuse if prices moved. */
function toOrderInput(draft: OrderDraft) {
  const { customer, delivery } = draft;
  return {
    locale: draft.locale,
    customer: {
      fullName: customer.fullName,
      phone: customer.phone,
      ...(customer.email && { email: customer.email }),
    },
    delivery: {
      date: delivery.date,
      slotId: delivery.slot.id,
      recipientName: delivery.recipient.name,
      recipientPhone: delivery.recipient.phone,
      address: delivery.address,
      instructions: delivery.instructions,
      giftMessage: delivery.giftMessage,
      anonymous: delivery.anonymous,
    },
    lines: draft.lines.map((line) => ({
      productId: line.productId,
      size: line.size,
      addOnIds: line.addOns.map((addOn) => addOn.id),
      quantity: line.quantity,
    })),
    expectedTotal: draft.total,
  };
}

/**
 * POST /api/orders. The idempotency key identifies this checkout attempt:
 * resending it (after a timeout, a double click) returns the same order.
 */
export async function submitOrder(
  apiUrl: string,
  draft: OrderDraft,
  idempotencyKey: string,
): Promise<Order> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(toOrderInput(draft)),
    });
  } catch {
    throw new OrderFailedError('UNAVAILABLE', false);
  }

  if (response.ok) return ((await response.json()) as { order: Order }).order;

  const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
  const code = body?.error?.code ?? '';
  if (refusalCodes.has(code)) throw new OrderFailedError(code as OrderFailure, true);
  // 5xx, or a validation error the checkout's own checks should have caught.
  throw new OrderFailedError('UNAVAILABLE', response.status < 500);
}

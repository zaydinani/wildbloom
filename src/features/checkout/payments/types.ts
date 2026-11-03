import type { IconName } from '@/components/ui';
import type { OrderDraft, PaymentMethodId, PaymentStatus } from '@/lib/orders';

export interface PaymentResult {
  status: PaymentStatus;
  /** For hosted payment pages (Stripe Checkout, CMI…): where to send the customer. */
  redirectUrl?: string;
}

/**
 * A way to pay. To add one (e.g. Stripe):
 * 1. add its id to PaymentMethodId in lib/orders/types.ts,
 * 2. implement this interface (create the payment session on your server),
 * 3. register it in ./index.ts and add its label under "checkout.payment" in the messages.
 */
export interface PaymentProvider {
  id: PaymentMethodId;
  icon: IconName;
  /** Runs when the customer places the order. */
  process: (draft: OrderDraft) => Promise<PaymentResult>;
}

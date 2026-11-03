import type { PaymentMethodId } from '@/lib/orders';
import { cashOnDelivery } from './cashOnDelivery';
import type { PaymentProvider } from './types';

/** Payment methods offered at checkout, in display order. */
export const paymentProviders: PaymentProvider[] = [cashOnDelivery];

export function getPaymentProvider(id: PaymentMethodId): PaymentProvider {
  const provider = paymentProviders.find((candidate) => candidate.id === id);
  if (!provider) throw new Error(`Unknown payment method: ${id}`);
  return provider;
}

export type { PaymentProvider, PaymentResult } from './types';

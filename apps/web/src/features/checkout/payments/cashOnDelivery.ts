import type { PaymentProvider } from './types';

/** Cash on delivery: nothing to charge now, the courier collects the total. */
export const cashOnDelivery: PaymentProvider = {
  id: 'cod',
  icon: 'truck',
  process: async () => ({ status: 'pending' }),
};

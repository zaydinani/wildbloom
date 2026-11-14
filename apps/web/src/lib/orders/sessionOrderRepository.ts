import type { Order, OrderDraft, OrderRepository, PaymentStatus } from './types';

const STORAGE_KEY = 'wildbloom:lastOrder:v2';
// No 0/O/1/I to avoid confusion when read over the phone.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** "WB-YYMMDD-XXXX". */
function generateOrderNumber(now: Date): string {
  const date = now.toISOString().slice(2, 10).replaceAll('-', '');
  const random = crypto.getRandomValues(new Uint32Array(4));
  const suffix = Array.from(random, (value) => ALPHABET[value % ALPHABET.length]).join('');
  return `WB-${date}-${suffix}`;
}

/**
 * Demo repository with no backend: the order is kept in sessionStorage so the
 * confirmation page can display it. Nothing is sent anywhere.
 */
export const sessionOrderRepository: OrderRepository = {
  async create(draft: OrderDraft, paymentStatus: PaymentStatus): Promise<Order> {
    const now = new Date();
    const order: Order = {
      ...draft,
      number: generateOrderNumber(now),
      createdAt: now.toISOString(),
      paymentStatus,
    };
    this.remember(order);
    return order;
  },

  remember(order: Order): void {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(order));
    } catch {
      // Storage blocked: the confirmation page will show its fallback.
    }
  },

  getLastOrder(): Order | null {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Order) : null;
    } catch {
      return null;
    }
  },
};

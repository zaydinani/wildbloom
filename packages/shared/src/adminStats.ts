import type { AdminOrderListItem } from './adminOrders';
import type { Localized } from './locale';
import type { Money } from './money';
import type { IsoDate } from './schedule';

/**
 * GET /api/admin/stats: the overview page. Days, weeks (from Monday) and months
 * are the shop's calendar; revenue leaves cancelled orders out.
 */
export interface AdminStats {
  /** The shop's today. */
  today: IsoDate;
  ordersToday: number;
  revenue: { today: Money; week: Money; month: Money };
  /** Orders waiting for confirmation, whatever their date. */
  pendingCount: number;
  /** Today's deliveries per time slot (cancelled orders left out), in slot order. */
  deliveriesToday: { key: string; start: string; end: string; count: number }[];
  /** Best sellers of the last 30 days, by quantity. */
  topProducts: {
    productId: string | null;
    name: Localized;
    imageUrl: string | null;
    quantity: number;
    revenue: Money;
  }[];
  /** The 5 latest orders. */
  recentOrders: AdminOrderListItem[];
}

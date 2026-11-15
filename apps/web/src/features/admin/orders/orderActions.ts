import { AdminApiError } from '@/lib/admin-api';

/** What to tell the user after a failed order action (keys under "admin.orders.errors"). */
export type OrderActionError =
  | 'INVALID_STATUS_TRANSITION'
  | 'ORDER_CHANGED'
  | 'ORDER_NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'UNAVAILABLE';

const known = new Set<string>([
  'INVALID_STATUS_TRANSITION',
  'ORDER_CHANGED',
  'ORDER_NOT_FOUND',
  'VALIDATION_ERROR',
]);

export function orderActionError(error: unknown): OrderActionError {
  if (error instanceof AdminApiError && known.has(error.code)) {
    return error.code as OrderActionError;
  }
  return 'UNAVAILABLE';
}

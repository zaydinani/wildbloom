import { AdminApiError } from '@/lib/admin-api';

/** What to tell the user after a failed product action (keys under "admin.products.errors"). */
export type ProductActionError =
  | 'SLUG_TAKEN'
  | 'UNKNOWN_REFERENCE'
  | 'PRODUCT_HAS_ORDERS'
  | 'PRODUCT_NOT_FOUND'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'FILE_REQUIRED'
  | 'INVALID_UPLOAD'
  | 'VALIDATION_ERROR'
  | 'UNAVAILABLE';

const known = new Set<string>([
  'SLUG_TAKEN',
  'UNKNOWN_REFERENCE',
  'PRODUCT_HAS_ORDERS',
  'PRODUCT_NOT_FOUND',
  'FILE_TOO_LARGE',
  'UNSUPPORTED_FILE_TYPE',
  'FILE_REQUIRED',
  'INVALID_UPLOAD',
  'VALIDATION_ERROR',
]);

export function productActionError(error: unknown): ProductActionError {
  if (error instanceof AdminApiError && known.has(error.code)) {
    return error.code as ProductActionError;
  }
  return 'UNAVAILABLE';
}

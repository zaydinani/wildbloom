import { canChangeStatus, nextStatuses, orderStatuses } from '@wildbloom/shared';
import { describe, expect, it } from 'vitest';
import { orderActionError } from '@/features/admin/orders/orderActions';
import {
  ordersHref,
  parseOrderQuery,
  sortHref,
  toOrderParams,
} from '@/features/admin/orders/orderQuery';
import { AdminApiError } from '@/lib/admin-api';
import { internationalPhone } from '@/lib/whatsapp';

describe('order status rules', () => {
  it('moves one step forward, or cancels before delivery', () => {
    expect(nextStatuses('PENDING')).toEqual(['CONFIRMED', 'CANCELLED']);
    expect(nextStatuses('CONFIRMED')).toEqual(['PREPARING', 'CANCELLED']);
    expect(nextStatuses('PREPARING')).toEqual(['OUT_FOR_DELIVERY', 'CANCELLED']);
    expect(nextStatuses('OUT_FOR_DELIVERY')).toEqual(['DELIVERED', 'CANCELLED']);
    expect(nextStatuses('DELIVERED')).toEqual([]);
    expect(nextStatuses('CANCELLED')).toEqual([]);
  });

  it('never skips a step, goes back, or leaves a final status', () => {
    expect(canChangeStatus('PENDING', 'PREPARING')).toBe(false);
    expect(canChangeStatus('CONFIRMED', 'PENDING')).toBe(false);
    for (const status of orderStatuses) {
      expect(canChangeStatus('DELIVERED', status)).toBe(false);
      expect(canChangeStatus('CANCELLED', status)).toBe(false);
    }
  });
});

describe('orders list URL', () => {
  it('reads defaults from an empty URL', () => {
    expect(parseOrderQuery({})).toMatchObject({
      sort: 'createdAt',
      dir: 'desc',
      page: 1,
      pageSize: 20,
    });
  });

  it('keeps valid params and drops only the invalid ones', () => {
    const query = parseOrderQuery({ status: 'PENDING', page: 'abc', q: 'WB-1', today: '1' });
    expect(query).toMatchObject({ status: 'PENDING', page: 1, q: 'WB-1', today: true });
  });

  it('treats empty form values as unset', () => {
    expect(parseOrderQuery({ status: '', q: '', from: '' })).toMatchObject({
      status: undefined,
      q: undefined,
      from: undefined,
    });
  });

  it('writes short URLs: defaults left out, flags as 1', () => {
    const query = parseOrderQuery({ status: 'CONFIRMED', today: '1', page: '3' });
    expect(toOrderParams(query)).toEqual({ status: 'CONFIRMED', today: '1', page: '3' });
    expect(toOrderParams(parseOrderQuery({}))).toEqual({});
  });

  it('goes back to page 1 when a filter changes, but not when paging', () => {
    const query = parseOrderQuery({ page: '4' });
    expect(ordersHref(query, { status: 'PENDING' }).query).toEqual({ status: 'PENDING' });
    expect(ordersHref(query, { page: 5 }).query).toEqual({ page: '5' });
  });

  it('flips the direction when sorting the same column again', () => {
    const byDate = parseOrderQuery({});
    expect(sortHref(byDate, 'createdAt').query).toEqual({ dir: 'asc' });
    expect(sortHref(byDate, 'total').query).toEqual({ sort: 'total' });
    expect(sortHref(parseOrderQuery({ sort: 'total' }), 'total').query).toEqual({
      sort: 'total',
      dir: 'asc',
    });
  });
});

describe('internationalPhone', () => {
  it('adds the shop’s calling code to local numbers', () => {
    expect(internationalPhone('06 12 34 56 78', '212')).toBe('212612345678');
  });

  it('keeps numbers that already have a country code', () => {
    expect(internationalPhone('+33 6 12 34 56 78', '212')).toBe('33612345678');
    expect(internationalPhone('0033612345678', '212')).toBe('33612345678');
    expect(internationalPhone('212612345678', '212')).toBe('212612345678');
  });
});

describe('orderActionError', () => {
  it('passes known API codes through and calls anything else unavailable', () => {
    const api = (code: string) => new AdminApiError(409, code, '');
    expect(orderActionError(api('INVALID_STATUS_TRANSITION'))).toBe('INVALID_STATUS_TRANSITION');
    expect(orderActionError(api('ORDER_CHANGED'))).toBe('ORDER_CHANGED');
    expect(orderActionError(api('INTERNAL_ERROR'))).toBe('UNAVAILABLE');
    expect(orderActionError(new TypeError('fetch failed'))).toBe('UNAVAILABLE');
  });
});

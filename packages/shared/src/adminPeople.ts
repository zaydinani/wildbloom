import { z } from 'zod';
import { optionalParam } from './api';
import { emailSchema, newPasswordSchema, roles, type Role } from './auth';
import type { AdminOrderListItem } from './adminOrders';
import type { Money } from './money';

/*
 * Customers (STAFF and OWNER, read only) and dashboard users (OWNER only).
 * Messages are translation keys (admin.users.fieldErrors.<key>).
 */

export const adminCustomerSorts = ['name', 'createdAt', 'orderCount', 'lastOrderAt'] as const;

export const adminCustomerListQuerySchema = z.object({
  /** Name, email, or phone digits (3+). */
  q: optionalParam(z.string().trim().min(1).max(100)),
  sort: optionalParam(z.enum(adminCustomerSorts)).transform((value) => value ?? 'lastOrderAt'),
  dir: optionalParam(z.enum(['asc', 'desc'])).transform((value) => value ?? 'desc'),
  page: optionalParam(z.coerce.number().int().min(1)).transform((value) => value ?? 1),
  pageSize: optionalParam(z.coerce.number().int().min(1).max(100)).transform(
    (value) => value ?? 20,
  ),
});
export type AdminCustomerListQuery = z.output<typeof adminCustomerListQuerySchema>;

export interface AdminCustomerListItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  orderCount: number;
  /** Orders that weren't cancelled, added up. */
  totalSpent: Money;
  /** ISO timestamp of the latest order, or null. */
  lastOrderAt: string | null;
  createdAt: string;
}

export interface AdminCustomerList {
  items: AdminCustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminCustomerDetail extends AdminCustomerListItem {
  /** Newest first. */
  orders: AdminOrderListItem[];
}

const name = z.string().trim().min(1, 'required').max(80, 'tooLong');
const role = z.enum(roles);

export const createUserSchema = z.object({
  name,
  email: emailSchema,
  role,
  /** Given to the person, who can change it from the dashboard. */
  password: newPasswordSchema,
});
export type CreateUserInput = z.output<typeof createUserSchema>;

export const updateUserSchema = z
  .object({ name, role, active: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'required');
export type UpdateUserInput = z.output<typeof updateUserSchema>;

export const resetPasswordSchema = z.object({ password: newPasswordSchema });

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

/** The API's refusals for user changes, for translation. */
export const userErrorCodes = [
  'EMAIL_TAKEN',
  'CANNOT_CHANGE_SELF',
  'LAST_OWNER',
  'USER_NOT_FOUND',
] as const;

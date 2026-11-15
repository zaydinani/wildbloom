import { z } from 'zod';

/*
 * Dashboard sign-in contracts. Validation messages are translation keys, like the
 * checkout schemas, so the dashboard can show them in French or English.
 */

/**
 * Name of the httpOnly cookie holding the dashboard session. The API sets it;
 * the storefront's server reads it to forward it to the API on behalf of the user.
 */
export const SESSION_COOKIE = 'wb_session';

export const roles = ['OWNER', 'STAFF'] as const;
export type Role = (typeof roles)[number];

/** Whether `user` may do what `role` may. Owners may do everything staff may. */
export function hasRole(user: { role: Role }, role: Role): boolean {
  return user.role === role || user.role === 'OWNER';
}

/** A signed-in dashboard user, as the API returns it. Never carries the password hash. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** bcrypt only reads the first 72 bytes of a password: refuse longer ones rather than cut them. */
const BCRYPT_MAX_BYTES = 72;
export const PASSWORD_MIN_LENGTH = 12;

const email = z.string().trim().toLowerCase().pipe(z.email('email'));

export const loginSchema = z.object({
  email,
  // No length rule here: the API answers any wrong password the same way.
  password: z.string().min(1, 'required').max(200, 'tooLong'),
});

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'tooShort')
  .refine((value) => new TextEncoder().encode(value).length <= BCRYPT_MAX_BYTES, 'tooLong');

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'required').max(200, 'tooLong'),
    newPassword,
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: 'samePassword',
    path: ['newPassword'],
  });

export type LoginInput = z.output<typeof loginSchema>;
export type ChangePasswordInput = z.output<typeof changePasswordSchema>;

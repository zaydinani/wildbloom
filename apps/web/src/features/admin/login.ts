import { loginSchema } from '@wildbloom/shared';
import { AdminApiError } from '@/lib/admin-api';

/*
 * Login rules, free of React so they can be tested on their own. Messages are
 * translation keys under "admin.login.errors".
 */

export type LoginValues = { email: string; password: string };
/** The shared login schema's messages (keys under "admin.login.errors"). */
export type LoginErrorKey = 'required' | 'email' | 'tooLong';
export type LoginFieldErrors = Partial<Record<keyof LoginValues, LoginErrorKey>>;

/** Field errors before sending (empty when the form can be sent). */
export function validateLogin(values: LoginValues): LoginFieldErrors {
  const result = loginSchema.safeParse(values);
  if (result.success) return {};
  const errors: LoginFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof LoginValues;
    errors[field] ??= issue.message as LoginErrorKey;
  }
  return errors;
}

export type LoginFailure = 'INVALID_CREDENTIALS' | 'RATE_LIMITED' | 'UNAVAILABLE';

/** What to tell the user after a failed login. Anything unexpected reads as "try again later". */
export function loginFailure(error: unknown): LoginFailure {
  if (error instanceof AdminApiError) {
    if (error.code === 'INVALID_CREDENTIALS' || error.code === 'RATE_LIMITED') return error.code;
  }
  return 'UNAVAILABLE';
}

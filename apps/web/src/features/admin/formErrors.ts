import type { z } from 'zod';
import { AdminApiError } from '@/lib/admin-api';

/*
 * Validation and API errors for the dashboard's forms (categories, add-ons,
 * delivery, settings, users). The shared schemas use translation keys as
 * messages; they are shown from "admin.form.fieldErrors".
 */

/** Keys under admin.form.fieldErrors. */
export const formFieldErrorKeys = [
  'required',
  'tooLong',
  'tooShort',
  'tooMany',
  'tooLarge',
  'slug',
  'slugTaken',
  'url',
  'imageRequired',
  'sortOrder',
  'price',
  'pricePositive',
  'amount',
  'days',
  'minutes',
  'allClosed',
  'slotKey',
  'endAfterStart',
  'closesAfterOpens',
  'phone',
  'whatsapp',
  'email',
  'invalid',
] as const;
export type FormFieldErrorKey = (typeof formFieldErrorKeys)[number];

/** Field path ("translations.fr.name") → message key. */
export type FormFieldErrors = Record<string, FormFieldErrorKey>;

const known = new Set<string>(formFieldErrorKeys);

/** Turns a zod error into one message key per field (the first one). */
export function toFieldErrors(error: z.ZodError): FormFieldErrors {
  const errors: FormFieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (errors[path]) continue;
    errors[path] = known.has(issue.message) ? (issue.message as FormFieldErrorKey) : 'invalid';
  }
  return errors;
}

/** Checks values with a schema: the parsed input, or the field errors. */
export function checkForm<T extends z.ZodType>(
  schema: T,
  values: unknown,
): { input: z.output<T>; errors?: undefined } | { input?: undefined; errors: FormFieldErrors } {
  const result = schema.safeParse(values);
  return result.success ? { input: result.data } : { errors: toFieldErrors(result.error) };
}

/** API refusals the dashboard explains (keys under "admin.form.errors"). */
export const formErrorCodes = [
  'SLUG_TAKEN',
  'IN_USE',
  'SLOT_KEY_TAKEN',
  'LAST_ACTIVE_SLOT',
  'SLOT_ORDER_MISMATCH',
  'EMAIL_TAKEN',
  'CANNOT_CHANGE_SELF',
  'LAST_OWNER',
  'NOT_FOUND',
  'FORBIDDEN',
  'FILE_TOO_LARGE',
  'UNSUPPORTED_FILE_TYPE',
  'VALIDATION_ERROR',
  'UNAVAILABLE',
] as const;
export type FormErrorCode = (typeof formErrorCodes)[number];

const knownCodes = new Set<string>(formErrorCodes);

/** Any failed call → the message key to show. All the *_NOT_FOUND codes read the same. */
export function formErrorCode(error: unknown): FormErrorCode {
  if (!(error instanceof AdminApiError)) return 'UNAVAILABLE';
  if (error.code.endsWith('_NOT_FOUND')) return 'NOT_FOUND';
  return knownCodes.has(error.code) ? (error.code as FormErrorCode) : 'UNAVAILABLE';
}

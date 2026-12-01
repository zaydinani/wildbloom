'use client';

import { useMemo, useState, type SetStateAction } from 'react';
import { useTranslations } from 'next-intl';
import { AdminApiError } from '@/lib/admin-api';
import { formErrorCode, type FormErrorCode, type FormFieldErrors } from './formErrors';
import { useUnsavedChanges } from './useUnsavedChanges';

/** A value already refused by the API (e.g. a slug in use): shown while the field still holds it. */
type TakenValue = { path: string; value: string; key: FormFieldErrors[string] };

type Check<V, I> = (
  values: V,
) => { input: I; errors?: undefined } | { input?: undefined; errors: FormFieldErrors };

function valueAt(values: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (current, part) =>
        current && typeof current === 'object'
          ? (current as Record<string, unknown>)[part]
          : undefined,
      values,
    );
}

/**
 * State shared by the dashboard's forms: values and their last saved copy,
 * errors that follow the values once a save was attempted, the API's refusal,
 * a busy flag, and a warning before leaving with unsaved changes.
 */
export function useAdminForm<V, I>({ initial, check }: { initial: V; check: Check<V, I> }) {
  const t = useTranslations('admin.form');
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<FormErrorCode | null>(null);
  const [taken, setTaken] = useState<TakenValue | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const errors = useMemo<FormFieldErrors>(() => {
    const found = submitted ? { ...(check(values).errors ?? {}) } : {};
    if (taken && valueAt(values, taken.path) === taken.value) found[taken.path] = taken.key;
    return found;
  }, [submitted, values, check, taken]);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  useUnsavedChanges(dirty && busy === null, t('unsavedConfirm'));

  /** The translated message of a field, if it has one. */
  const fieldError = (path: string) => {
    const key = errors[path];
    return key ? t(`fieldErrors.${key}`) : undefined;
  };

  /** Values saved by the server become the new starting point. */
  const reset = (next: V) => {
    setSaved(next);
    setValues(next);
    setSubmitted(false);
    setTaken(null);
  };

  /**
   * Checks the values, then runs `send` with the input. Returns false when the
   * form has errors or the API refused (the reason is then in `serverError`).
   * `takenPath` maps an API refusal to the field it concerns.
   */
  const submit = async (
    send: (input: I) => Promise<void>,
    takenPath?: (error: AdminApiError) => string | null,
  ): Promise<boolean> => {
    setServerError(null);
    setSubmitted(true);
    const result = check(values);
    if (result.errors) return false;
    return run('save', async () => {
      try {
        await send(result.input!);
      } catch (error) {
        const path = error instanceof AdminApiError ? takenPath?.(error) : null;
        if (path) {
          const value = valueAt(values, path);
          if (typeof value === 'string') setTaken({ path, value, key: 'slugTaken' });
        }
        throw error;
      }
    });
  };

  /** Runs an action (save, delete…) with the busy flag set and API errors caught. */
  const run = async (name: string, action: () => Promise<void>): Promise<boolean> => {
    setBusy(name);
    setServerError(null);
    try {
      await action();
      return true;
    } catch (error) {
      setServerError(formErrorCode(error));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return {
    values,
    setValues: (next: SetStateAction<V>) => setValues(next),
    errors,
    fieldError,
    hasErrors: Object.keys(errors).length > 0,
    serverError,
    setServerError,
    busy,
    dirty,
    submit,
    run,
    reset,
    /** Marks the current values as saved (e.g. right before leaving after a delete). */
    markSaved: () => setSaved(values),
  };
}

import { defaultLocale, locales, type Locale, type Localized } from '@wildbloom/shared';

/**
 * Translation rows → `{ fr, en }`. A missing language falls back to the default
 * one (then to any), so a half-translated row still renders instead of crashing.
 */
export function toLocalized<T extends { locale: Locale }>(
  rows: T[],
  pick: (row: T) => string,
): Localized {
  const byLocale = new Map(rows.map((row) => [row.locale, pick(row)]));
  const fallback = byLocale.get(defaultLocale) ?? rows.map(pick)[0] ?? '';
  return Object.fromEntries(
    locales.map((locale) => [locale, byLocale.get(locale) ?? fallback]),
  ) as Localized;
}

/** Like toLocalized, but undefined when no row has a value (optional texts). */
export function toOptionalLocalized<T extends { locale: Locale }>(
  rows: T[],
  pick: (row: T) => string | null,
): Localized | undefined {
  const present = rows.filter((row) => pick(row));
  return present.length > 0 ? toLocalized(present, (row) => pick(row) ?? '') : undefined;
}

/** The value for one language, falling back like toLocalized. */
export function pickLocale<T extends { locale: Locale }>(
  rows: T[],
  locale: Locale,
  pick: (row: T) => string,
): string {
  return toLocalized(rows, pick)[locale];
}

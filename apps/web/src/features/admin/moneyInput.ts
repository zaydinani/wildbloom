/*
 * Money typed in the dashboard. Shop staff type amounts in the currency's main
 * unit ("450", "450,50", "1 200"); the API stores integers in minor units.
 */

/** Digits after the decimal point for a currency (MAD and EUR: 2). */
export function currencyDecimals(currency: string): number {
  return (
    new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

/**
 * "450" → 45000, "450,5" → 45050 (with 2 decimals). Spaces (also the narrow
 * no-break spaces French formatting uses) are ignored, a comma or a dot is the
 * decimal separator. Returns null when the text isn't an amount.
 */
export function parseMoneyInput(text: string, currency: string): number | null {
  const decimals = currencyDecimals(currency);
  const cleaned = text.replace(/[\s  ]/g, '').replace(',', '.');
  const pattern = decimals > 0 ? new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`) : /^\d+$/;
  if (!pattern.test(cleaned)) return null;
  const [whole = '0', fraction = ''] = cleaned.split('.');
  return Number(whole) * 10 ** decimals + Number(fraction.padEnd(decimals, '0') || '0');
}

/** 45000 → "450", 45050 → "450,50" in French and "450.50" in English. */
export function formatMoneyInput(amount: number, currency: string, locale: string): string {
  const decimals = currencyDecimals(currency);
  const whole = Math.floor(amount / 10 ** decimals);
  const fraction = amount % 10 ** decimals;
  if (fraction === 0) return String(whole);
  const separator = locale === 'fr' ? ',' : '.';
  return `${whole}${separator}${String(fraction).padStart(decimals, '0')}`;
}

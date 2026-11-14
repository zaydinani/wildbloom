import { randomInt } from 'node:crypto';
import type { IsoDate } from '@wildbloom/shared';

// No 0/O/1/I, to avoid confusion when the number is read over the phone.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 4;

/**
 * "WB-YYMMDD-XXXX": the shop's date plus a random code (about a million per
 * day). The same format the storefront's demo orders use. Collisions are
 * possible, so the caller retries on a duplicate.
 */
export function generateOrderNumber(shopDate: IsoDate): string {
  const date = shopDate.slice(2).replaceAll('-', '');
  const code = Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]);
  return `WB-${date}-${code.join('')}`;
}

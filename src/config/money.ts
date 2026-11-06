import type { Money } from './types';

/** The shop's currency (ISO 4217). Every price in the config and catalogue uses it. */
export const currencyCode = 'MAD';

/** An amount in minor units (centimes): `minorUnits(2000)` is 20.00 MAD. */
export const minorUnits = (amount: number): Money => ({ amount, currency: currencyCode });

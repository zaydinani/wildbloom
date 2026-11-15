import { describe, expect, it } from 'vitest';
import { startOfDayInZone } from '../src/lib/zonedTime';

describe('startOfDayInZone', () => {
  it('gives the UTC instant of midnight in the shop’s time zone', () => {
    // Tangier is UTC+1 in November 2026.
    expect(startOfDayInZone('2026-11-16', 'Africa/Casablanca').toISOString()).toBe(
      '2026-11-15T23:00:00.000Z',
    );
    expect(startOfDayInZone('2026-11-16', 'UTC').toISOString()).toBe('2026-11-16T00:00:00.000Z');
  });

  it('follows clock changes (Paris moves to summer time on 29 March 2026)', () => {
    expect(startOfDayInZone('2026-03-29', 'Europe/Paris').toISOString()).toBe(
      '2026-03-28T23:00:00.000Z',
    );
    expect(startOfDayInZone('2026-03-30', 'Europe/Paris').toISOString()).toBe(
      '2026-03-29T22:00:00.000Z',
    );
  });
});

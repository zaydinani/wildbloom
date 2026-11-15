import type { IsoDate } from '@wildbloom/shared';

/** How far `timeZone` is ahead of UTC at `instant`, in milliseconds. */
function zoneOffset(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/**
 * The UTC instant at which `date` starts in `timeZone` (midnight there).
 * Orders are stored in UTC; filters speak in the shop's calendar days.
 */
export function startOfDayInZone(date: IsoDate, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const midnightUtc = Date.UTC(year!, month! - 1, day!);
  const first = midnightUtc - zoneOffset(new Date(midnightUtc), timeZone);
  // Around a clock change the offset at the result can differ: correct once.
  return new Date(midnightUtc - zoneOffset(new Date(first), timeZone));
}

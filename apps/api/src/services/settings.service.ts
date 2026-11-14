import {
  getDeliveryOptions,
  localizedSchema,
  openingHoursSchema,
  shopClock,
  weekdaySchema,
  type DeliveryAvailability,
  type IsoDate,
  type PublicSettings,
  type TimeOfDay,
} from '@wildbloom/shared';
import { z } from 'zod';
import { HttpError } from '../lib/httpError';
import { prisma } from '../lib/prisma';

// JSON and text columns are checked on the way out: a bad value typed into the
// database shows up as a clear error, not as a broken page.
const cityColumn = localizedSchema;
const hoursColumn = z.array(openingHoursSchema);
const closedDaysColumn = z.array(weekdaySchema);

/** The shop settings anyone may read, with the active time slots. */
export async function getPublicSettings(): Promise<PublicSettings> {
  const [settings, slots] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
    prisma.timeSlot.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
  ]);
  if (!settings) {
    throw new HttpError(503, 'SETTINGS_MISSING', 'The shop settings are not set up yet.');
  }

  const money = (amount: number) => ({ amount, currency: settings.currency });
  const city = cityColumn.parse(settings.city);
  return {
    shopName: settings.shopName,
    currency: settings.currency,
    timeZone: settings.timezone,
    contact: { phone: settings.phone, email: settings.email, whatsapp: settings.whatsappNumber },
    address: { streetAddress: settings.streetAddress, postalCode: settings.postalCode, city },
    localPhonePattern: settings.localPhonePattern,
    hours: hoursColumn.parse(settings.openingHours),
    delivery: {
      sameDayCutoff: settings.sameDayCutoff as TimeOfDay,
      maxDaysAhead: settings.maxDaysAhead,
      leadTimeMinutes: settings.leadTimeMinutes,
      closedDays: closedDaysColumn.parse(settings.closedDays),
      city,
      fee: money(settings.deliveryFee),
      freeAbove: settings.freeDeliveryAbove === null ? null : money(settings.freeDeliveryAbove),
      timeSlots: slots.map((slot) => ({
        id: slot.key,
        start: slot.startTime as TimeOfDay,
        end: slot.endTime as TimeOfDay,
      })),
    },
  };
}

/** Bookable slots for a date, judged by the shop's clock (time zone, cutoff, lead time). */
export async function getDeliveryAvailability(
  date: IsoDate,
  now: Date = new Date(),
): Promise<DeliveryAvailability> {
  const { timeZone, delivery } = await getPublicSettings();
  return { date, ...getDeliveryOptions(date, shopClock(timeZone, now), delivery) };
}

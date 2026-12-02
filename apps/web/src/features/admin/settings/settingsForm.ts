import {
  deliveryRulesInputSchema,
  storeSettingsInputSchema,
  timeSlotInputSchema,
  type AdminDeliverySettings,
  type AdminStoreSettings,
  type AdminTimeSlot,
  type DeliveryRulesInput,
  type OpeningHours,
  type StoreSettingsInput,
  type TimeSlotInput,
  type Weekday,
} from '@wildbloom/shared';
import type { Locale } from '@/i18n/locales';
import { checkForm, type FormFieldErrors } from '../formErrors';
import { formatMoneyInput, parseMoneyInput } from '../moneyInput';

/*
 * Form state of the delivery rules, time slots and shop details, and its
 * conversion to the API's input (amounts typed in the shop's currency).
 */

export const weekdays: Weekday[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

type Result<I> = { input: I; errors?: undefined } | { input?: undefined; errors: FormFieldErrors };

const wholeNumber = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN);

export type DeliveryRulesValues = {
  fee: string;
  /** Free delivery from an amount, or never. */
  freeEnabled: boolean;
  freeAbove: string;
  sameDayCutoff: string;
  maxDaysAhead: string;
  leadTimeMinutes: string;
  closedDays: Weekday[];
};

export function deliveryToValues(
  settings: AdminDeliverySettings,
  locale: Locale,
): DeliveryRulesValues {
  const { rules, currency } = settings;
  return {
    fee: formatMoneyInput(rules.fee, currency, locale),
    freeEnabled: rules.freeAbove !== null,
    freeAbove: rules.freeAbove === null ? '' : formatMoneyInput(rules.freeAbove, currency, locale),
    sameDayCutoff: rules.sameDayCutoff,
    maxDaysAhead: String(rules.maxDaysAhead),
    leadTimeMinutes: String(rules.leadTimeMinutes),
    closedDays: [...rules.closedDays],
  };
}

export function valuesToDeliveryRules(
  values: DeliveryRulesValues,
  currency: string,
): Result<DeliveryRulesInput> {
  const fee = parseMoneyInput(values.fee, currency);
  const freeAbove = values.freeEnabled ? parseMoneyInput(values.freeAbove, currency) : null;
  const result = checkForm(deliveryRulesInputSchema, {
    fee: fee ?? 0,
    freeAbove: values.freeEnabled ? (freeAbove ?? 0) : null,
    sameDayCutoff: values.sameDayCutoff,
    maxDaysAhead: wholeNumber(values.maxDaysAhead),
    leadTimeMinutes: wholeNumber(values.leadTimeMinutes),
    // In week order, whatever order they were ticked in.
    closedDays: weekdays.filter((day) => values.closedDays.includes(day)),
  });
  const errors: FormFieldErrors = { ...(result.errors ?? {}) };
  if (fee === null) errors.fee = values.fee.trim() ? 'amount' : 'required';
  if (values.freeEnabled && freeAbove === null) {
    errors.freeAbove = values.freeAbove.trim() ? 'amount' : 'required';
  }
  if (errors.sameDayCutoff) errors.sameDayCutoff = 'invalid';
  if (Object.keys(errors).length > 0) return { errors };
  return { input: result.input! };
}

export type TimeSlotValues = {
  key: string;
  startTime: string;
  endTime: string;
  active: boolean;
};

export const slotToValues = (slot: AdminTimeSlot): TimeSlotValues => ({
  key: slot.key,
  startTime: slot.startTime,
  endTime: slot.endTime,
  active: slot.active,
});

export const emptySlotValues = (): TimeSlotValues => ({
  key: '',
  startTime: '',
  endTime: '',
  active: true,
});

export function valuesToTimeSlot(values: TimeSlotValues): Result<TimeSlotInput> {
  const result = checkForm(timeSlotInputSchema, values);
  if (!result.errors) return result;
  const errors = { ...result.errors };
  // An empty or partial time reads as "required" rather than "invalid".
  for (const field of ['startTime', 'endTime'] as const) {
    if (errors[field] && !values[field]) errors[field] = 'required';
  }
  return { errors };
}

/** The slots' new order after moving one up (-1) or down (+1). */
export function moveSlot(ids: string[], id: string, offset: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + offset;
  if (from === -1 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

export type StoreSettingsValues = Omit<AdminStoreSettings, 'openingHours' | 'orderEmail'> & {
  /** Empty: order emails go to the contact email. */
  orderEmail: string;
  openingHours: { days: Weekday[]; opens: string; closes: string }[];
};

export const storeToValues = (settings: AdminStoreSettings): StoreSettingsValues => ({
  ...settings,
  city: { ...settings.city },
  orderEmail: settings.orderEmail ?? '',
  openingHours: settings.openingHours.map((hours) => ({ ...hours, days: [...hours.days] })),
});

export function valuesToStoreSettings(values: StoreSettingsValues): Result<StoreSettingsInput> {
  const result = checkForm(storeSettingsInputSchema, {
    ...values,
    // Spaces and a leading + are fine to type; wa.me needs digits only.
    whatsappNumber: values.whatsappNumber.replace(/[\s+.-]/g, ''),
    openingHours: values.openingHours.map((hours) => ({
      ...hours,
      days: weekdays.filter((day) => hours.days.includes(day)),
    })) as OpeningHours[],
  });
  if (!result.errors) return result;
  const errors: FormFieldErrors = {};
  for (const [path, key] of Object.entries(result.errors)) {
    // Times and days of an opening-hours row: "required" when left empty.
    const match = /^openingHours\.(\d+)\.(opens|closes|days)$/.exec(path);
    if (match) {
      const row = values.openingHours[Number(match[1])];
      const field = match[2] as 'opens' | 'closes' | 'days';
      const empty = field === 'days' ? row?.days.length === 0 : !row?.[field];
      errors[path] = empty ? 'required' : key;
    } else errors[path] = key;
  }
  return { errors };
}

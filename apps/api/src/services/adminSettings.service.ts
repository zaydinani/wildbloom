import {
  localizedSchema,
  openingHoursSchema,
  weekdaySchema,
  type AdminDeliverySettings,
  type AdminStoreSettings,
  type AdminTimeSlot,
  type DeliveryRulesInput,
  type StoreSettingsInput,
  type TimeOfDay,
  type TimeSlotInput,
} from '@wildbloom/shared';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/httpError';
import { prisma } from '../lib/prisma';
import { serializable } from '../lib/serializable';
import { revalidateStorefront } from './revalidation.service';

/*
 * Delivery rules, time slots and shop details (OWNER only). Every write
 * refreshes the storefront's cached settings (checkout, footer, contact page).
 */

type Tx = Prisma.TransactionClient;
type SlotRow = Awaited<ReturnType<typeof prisma.timeSlot.findMany>>[number];

const missing = () =>
  new HttpError(503, 'SETTINGS_MISSING', 'The shop settings are not set up yet.');
const slotNotFound = () => new HttpError(404, 'SLOT_NOT_FOUND', 'No time slot with this id.');
const refreshSettings = () => revalidateStorefront(['settings']);

async function storeRow(db: Tx = prisma) {
  const row = await db.storeSettings.findUnique({ where: { id: 1 } });
  if (!row) throw missing();
  return row;
}

const toSlot = (row: SlotRow): AdminTimeSlot => ({
  id: row.id,
  key: row.key,
  startTime: row.startTime as TimeOfDay,
  endTime: row.endTime as TimeOfDay,
  active: row.active,
  sortOrder: row.sortOrder,
});

export async function getDeliverySettings(): Promise<AdminDeliverySettings> {
  const [row, slots] = await Promise.all([
    storeRow(),
    prisma.timeSlot.findMany({ orderBy: [{ sortOrder: 'asc' }, { startTime: 'asc' }] }),
  ]);
  return {
    currency: row.currency,
    rules: {
      fee: row.deliveryFee,
      freeAbove: row.freeDeliveryAbove,
      sameDayCutoff: row.sameDayCutoff as TimeOfDay,
      maxDaysAhead: row.maxDaysAhead,
      leadTimeMinutes: row.leadTimeMinutes,
      closedDays: z.array(weekdaySchema).parse(row.closedDays),
    },
    slots: slots.map(toSlot),
  };
}

export async function updateDeliveryRules(
  input: DeliveryRulesInput,
): Promise<AdminDeliverySettings> {
  await storeRow();
  await prisma.storeSettings.update({
    where: { id: 1 },
    data: {
      deliveryFee: input.fee,
      freeDeliveryAbove: input.freeAbove,
      sameDayCutoff: input.sameDayCutoff,
      maxDaysAhead: input.maxDaysAhead,
      leadTimeMinutes: input.leadTimeMinutes,
      closedDays: input.closedDays,
    },
  });
  await refreshSettings();
  return getDeliverySettings();
}

/** Checkout needs at least one slot: the last active one can't be switched off or deleted. */
async function assertOtherActiveSlot(tx: Tx, exceptId: string) {
  const others = await tx.timeSlot.count({ where: { active: true, id: { not: exceptId } } });
  if (others === 0) {
    throw new HttpError(409, 'LAST_ACTIVE_SLOT', 'At least one time slot must stay active.');
  }
}

function keyTaken(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
const keyTakenError = (key: string) =>
  new HttpError(409, 'SLOT_KEY_TAKEN', 'Another time slot uses this key.', { key });

export async function createTimeSlot(input: TimeSlotInput): Promise<AdminTimeSlot> {
  try {
    const last = await prisma.timeSlot.aggregate({ _max: { sortOrder: true } });
    const row = await prisma.timeSlot.create({
      data: { ...input, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    });
    await refreshSettings();
    return toSlot(row);
  } catch (error) {
    if (keyTaken(error)) throw keyTakenError(input.key);
    throw error;
  }
}

export async function updateTimeSlot(id: string, input: TimeSlotInput): Promise<AdminTimeSlot> {
  try {
    // Serializable: two owners switching off the last two slots at once can't both succeed.
    const row = await serializable(async (tx) => {
      const current = await tx.timeSlot.findUnique({ where: { id } });
      if (!current) throw slotNotFound();
      if (current.active && !input.active) await assertOtherActiveSlot(tx, id);
      return tx.timeSlot.update({ where: { id }, data: input });
    });
    await refreshSettings();
    return toSlot(row);
  } catch (error) {
    if (keyTaken(error)) throw keyTakenError(input.key);
    throw error;
  }
}

/** Past orders keep their own copy of the slot, so deleting one never changes them. */
export async function deleteTimeSlot(id: string): Promise<void> {
  await serializable(async (tx) => {
    const current = await tx.timeSlot.findUnique({ where: { id } });
    if (!current) throw slotNotFound();
    if (current.active) await assertOtherActiveSlot(tx, id);
    await tx.timeSlot.delete({ where: { id } });
  });
  await refreshSettings();
}

/** New display order: every slot id, once. */
export async function reorderTimeSlots(ids: string[]): Promise<AdminTimeSlot[]> {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.timeSlot.findMany({ select: { id: true } });
    const known = new Set(existing.map((slot) => slot.id));
    if (ids.length !== known.size || ids.some((id) => !known.has(id))) {
      throw new HttpError(422, 'SLOT_ORDER_MISMATCH', 'Send every time slot id exactly once.');
    }
    for (const [sortOrder, id] of ids.entries()) {
      await tx.timeSlot.update({ where: { id }, data: { sortOrder } });
    }
  });
  await refreshSettings();
  return (await getDeliverySettings()).slots;
}

export async function getStoreSettings(): Promise<AdminStoreSettings> {
  const row = await storeRow();
  return {
    shopName: row.shopName,
    city: localizedSchema.parse(row.city),
    streetAddress: row.streetAddress,
    postalCode: row.postalCode,
    phone: row.phone,
    whatsappNumber: row.whatsappNumber,
    email: row.email,
    orderEmail: row.orderEmail,
    openingHours: z.array(openingHoursSchema).parse(row.openingHours),
  };
}

export async function updateStoreSettings(input: StoreSettingsInput): Promise<AdminStoreSettings> {
  await storeRow();
  await prisma.storeSettings.update({
    where: { id: 1 },
    data: {
      shopName: input.shopName,
      city: input.city,
      streetAddress: input.streetAddress,
      postalCode: input.postalCode,
      phone: input.phone,
      whatsappNumber: input.whatsappNumber,
      email: input.email,
      orderEmail: input.orderEmail,
      openingHours: input.openingHours,
    },
  });
  await refreshSettings();
  return getStoreSettings();
}

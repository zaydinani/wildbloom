import {
  addDays,
  canChangeStatus,
  nextStatuses,
  shopClock,
  type AdminOrderDetail,
  type AdminOrderList,
  type AdminOrderListItem,
  type AdminOrderListQuery,
  type OrderStatus,
  type VariantSize,
} from '@wildbloom/shared';
import { Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/httpError';
import { prisma } from '../lib/prisma';
import { startOfDayInZone } from '../lib/zonedTime';
import { getPublicSettings } from './settings.service';

/*
 * Orders for the dashboard (STAFF and OWNER): list, detail, status changes
 * with history, internal notes. Prices and snapshots are never edited here.
 */

const notFound = () => new HttpError(404, 'ORDER_NOT_FOUND', 'No order with this id.');

const calendarDay = (date: Date) => date.toISOString().slice(0, 10);

/** What a row of an order list needs (also used by the overview and customer pages). */
export const orderListInclude = {
  customer: { select: { name: true, phone: true } },
  items: { select: { quantity: true } },
} satisfies Prisma.OrderInclude;

type OrderListRow = Prisma.OrderGetPayload<{ include: typeof orderListInclude }>;

export function toOrderListItem(row: OrderListRow): AdminOrderListItem {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    deliveryDate: calendarDay(row.deliveryDate),
    timeSlot: { start: row.timeSlotStart, end: row.timeSlotEnd },
    customer: row.customer,
    recipientName: row.recipientName,
    total: { amount: row.total, currency: row.currency },
    itemCount: row.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

/** Filters → Prisma where. Order dates are the shop's calendar days. */
function orderWhere(query: AdminOrderListQuery, timeZone: string): Prisma.OrderWhereInput {
  const and: Prisma.OrderWhereInput[] = [];
  if (query.status) and.push({ status: query.status });
  if (query.from || query.to) {
    and.push({
      createdAt: {
        ...(query.from && { gte: startOfDayInZone(query.from, timeZone) }),
        ...(query.to && { lt: startOfDayInZone(addDays(query.to, 1), timeZone) }),
      },
    });
  }
  if (query.deliveryDate) {
    and.push({ deliveryDate: new Date(`${query.deliveryDate}T00:00:00Z`) });
  }
  if (query.today) {
    and.push({ deliveryDate: new Date(`${shopClock(timeZone).date}T00:00:00Z`) });
  }
  if (query.q) {
    const digits = query.q.replace(/\D/g, '');
    and.push({
      OR: [
        { number: { contains: query.q, mode: 'insensitive' } },
        { customer: { name: { contains: query.q, mode: 'insensitive' } } },
        { recipientName: { contains: query.q, mode: 'insensitive' } },
        // Phones are stored as digits (with an optional +): search by their digits.
        ...(digits.length >= 3
          ? [
              { customer: { phone: { contains: digits } } },
              { recipientPhone: { contains: digits } },
            ]
          : []),
      ],
    });
  }
  return and.length > 0 ? { AND: and } : {};
}

export async function listOrders(query: AdminOrderListQuery): Promise<AdminOrderList> {
  const { timeZone } = await getPublicSettings();
  const where = orderWhere(query, timeZone);
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      // Ties (same delivery day, same total) show the newest first.
      orderBy: [{ [query.sort]: query.dir }, { createdAt: 'desc' }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: orderListInclude,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: rows.map(toOrderListItem),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getOrderDetail(id: string): Promise<AdminOrderDetail> {
  const row = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      items: { orderBy: { id: 'asc' }, include: { addOns: { orderBy: { id: 'asc' } } } },
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: { changedBy: { select: { id: true, name: true } } },
      },
    },
  });
  if (!row) throw notFound();
  const money = (amount: number) => ({ amount, currency: row.currency });

  return {
    id: row.id,
    number: row.number,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    locale: row.locale,
    paymentMethod: row.paymentMethod,
    customer: {
      id: row.customer.id,
      name: row.customer.name,
      phone: row.customer.phone,
      email: row.customer.email,
    },
    recipient: { name: row.recipientName, phone: row.recipientPhone },
    address: row.address,
    deliveryInstructions: row.deliveryInstructions,
    deliveryDate: calendarDay(row.deliveryDate),
    timeSlot: { key: row.timeSlotKey, start: row.timeSlotStart, end: row.timeSlotEnd },
    giftMessage: row.giftMessage,
    anonymous: row.anonymous,
    items: row.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      imageUrl: item.imageUrl,
      variantSize: item.variantSize.toLowerCase() as VariantSize,
      variantLabel: item.variantLabel,
      unitPrice: money(item.unitPrice),
      quantity: item.quantity,
      lineTotal: money(item.lineTotal),
      addOns: item.addOns.map((addOn) => ({ name: addOn.name, price: money(addOn.price) })),
    })),
    subtotal: money(row.subtotal),
    deliveryFee: money(row.deliveryFee),
    total: money(row.total),
    notes: row.notes,
    history: row.statusHistory.map((entry) => ({
      id: entry.id,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      note: entry.note,
      createdAt: entry.createdAt.toISOString(),
      changedBy: entry.changedBy,
    })),
  };
}

/**
 * Moves an order one allowed step (or cancels it) and records who did it.
 * The update only applies if the status is still the one checked, so two
 * people clicking at once can't both move the same order.
 */
export async function changeOrderStatus(
  id: string,
  change: { status: OrderStatus; note?: string },
  userId: string,
): Promise<AdminOrderDetail> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, select: { status: true } });
    if (!order) throw notFound();
    if (!canChangeStatus(order.status, change.status)) {
      throw new HttpError(
        409,
        'INVALID_STATUS_TRANSITION',
        `An order can't go from ${order.status} to ${change.status}.`,
        { from: order.status, to: change.status, allowed: nextStatuses(order.status) },
      );
    }
    const { count } = await tx.order.updateMany({
      where: { id, status: order.status },
      data: { status: change.status },
    });
    if (count === 0) {
      throw new HttpError(409, 'ORDER_CHANGED', 'The order changed meanwhile. Reload it.');
    }
    await tx.orderStatusHistory.create({
      data: {
        orderId: id,
        fromStatus: order.status,
        toStatus: change.status,
        changedById: userId,
        note: change.note ?? null,
      },
    });
  });
  return getOrderDetail(id);
}

/** Internal notes (staff only). An empty text clears them. */
export async function updateOrderNotes(id: string, notes: string): Promise<AdminOrderDetail> {
  try {
    await prisma.order.update({ where: { id }, data: { notes: notes || null } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw notFound();
    }
    throw error;
  }
  return getOrderDetail(id);
}

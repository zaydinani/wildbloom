import { addDays, shopClock, weekdayOf, type AdminStats, type Weekday } from '@wildbloom/shared';
import { prisma } from '../lib/prisma';
import { startOfDayInZone } from '../lib/zonedTime';
import { orderListInclude, toOrderListItem } from './adminOrder.service';
import { getPublicSettings } from './settings.service';

/*
 * Numbers for the overview page. Everything is counted in the shop's calendar
 * (time zone from the settings); revenue leaves cancelled orders out.
 */

const weekOrder: Weekday[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const notCancelled = { status: { not: 'CANCELLED' as const } };

export async function getStats(now: Date = new Date()): Promise<AdminStats> {
  const { timeZone, currency } = await getPublicSettings();
  const today = shopClock(timeZone, now).date;
  const weekStart = addDays(today, -weekOrder.indexOf(weekdayOf(today)));
  const monthStart = `${today.slice(0, 8)}01` as typeof today;
  const since = (date: typeof today) => ({ gte: startOfDayInZone(date, timeZone) });
  const revenueSince = async (date: typeof today) =>
    (
      await prisma.order.aggregate({
        where: { ...notCancelled, createdAt: since(date) },
        _sum: { total: true },
      })
    )._sum.total ?? 0;
  const todayDate = new Date(`${today}T00:00:00Z`);

  const [
    ordersToday,
    revenueToday,
    revenueWeek,
    revenueMonth,
    pendingCount,
    deliveryGroups,
    activeSlots,
    topGroups,
    recent,
  ] = await Promise.all([
    prisma.order.count({ where: { createdAt: since(today) } }),
    revenueSince(today),
    revenueSince(weekStart),
    revenueSince(monthStart),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.order.groupBy({
      by: ['timeSlotKey', 'timeSlotStart', 'timeSlotEnd'],
      where: { ...notCancelled, deliveryDate: todayDate },
      _count: { _all: true },
    }),
    prisma.timeSlot.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.orderItem.groupBy({
      by: ['productId'],
      where: { order: { ...notCancelled, createdAt: since(addDays(today, -29)) } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: orderListInclude }),
  ]);

  // Every active slot (even with no delivery), then any other slot an order still uses.
  const deliveriesToday = activeSlots.map((slot) => ({
    key: slot.key,
    start: slot.startTime,
    end: slot.endTime,
    count: 0,
  }));
  for (const group of deliveryGroups) {
    const slot = deliveriesToday.find(
      (entry) =>
        entry.key === group.timeSlotKey &&
        entry.start === group.timeSlotStart &&
        entry.end === group.timeSlotEnd,
    );
    if (slot) slot.count += group._count._all;
    else
      deliveriesToday.push({
        key: group.timeSlotKey,
        start: group.timeSlotStart,
        end: group.timeSlotEnd,
        count: group._count._all,
      });
  }
  deliveriesToday.sort((a, b) => a.start.localeCompare(b.start));

  // Names in both languages from the product; a deleted product keeps its order snapshot.
  const productIds = topGroups.flatMap((group) => (group.productId ? [group.productId] : []));
  const [products, deletedSnapshot] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        translations: true,
        images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
      },
    }),
    topGroups.some((group) => group.productId === null)
      ? prisma.orderItem.findFirst({
          where: { productId: null },
          orderBy: { createdAt: 'desc' },
          select: { productName: true, imageUrl: true },
        })
      : null,
  ]);

  const topProducts = topGroups.map((group) => {
    const product = products.find((candidate) => candidate.id === group.productId);
    const name = (locale: 'fr' | 'en') =>
      product?.translations.find((t) => t.locale === locale)?.name ??
      deletedSnapshot?.productName ??
      '';
    return {
      productId: group.productId,
      name: { fr: name('fr'), en: name('en') },
      imageUrl: product?.images[0]?.url ?? deletedSnapshot?.imageUrl ?? null,
      quantity: group._sum.quantity ?? 0,
      revenue: { amount: group._sum.lineTotal ?? 0, currency },
    };
  });

  const money = (amount: number) => ({ amount, currency });
  return {
    today,
    ordersToday,
    revenue: { today: money(revenueToday), week: money(revenueWeek), month: money(revenueMonth) },
    pendingCount,
    deliveriesToday,
    topProducts,
    recentOrders: recent.map(toOrderListItem),
  };
}

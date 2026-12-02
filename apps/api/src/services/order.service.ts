import {
  cartLineKey,
  getDeliveryDays,
  getSlotsFor,
  isSameDayOpen,
  isSameMoney,
  lineTotal,
  orderInputSchema,
  priceOrder,
  shopClock,
  type CartLine,
  type DeliveryRules,
  type IsoDate,
  type Locale,
  type Localized,
  type Money,
  type Order,
  type OrderErrorCode,
  type OrderInput,
  type ShopClock,
  type VariantSize,
} from '@wildbloom/shared';
import { Prisma } from '../generated/prisma/client';
import { fingerprint } from '../lib/fingerprint';
import { HttpError } from '../lib/httpError';
import { toLocalized } from '../lib/localized';
import { generateOrderNumber } from '../lib/orderNumber';
import { prisma } from '../lib/prisma';
import { notifyNewOrder } from './notification.service';
import { getPublicSettings } from './settings.service';

/*
 * Checkout. The browser sends what was chosen (products, sizes, add-ons,
 * quantities, delivery details); every price comes from the database and every
 * total is computed here with the shared pricing functions.
 */

export type PlaceOrderOptions = {
  /** The time the order is judged at (cutoff, slots). Tests pass a fixed one. */
  now?: Date;
  /** Order number generator; tests replace it to force collisions. */
  generateNumber?: (shopDate: IsoDate) => string;
};

export type PlaceOrderResult = {
  order: Order;
  /** True when the idempotency key matched an order placed earlier. */
  replayed: boolean;
};

const NUMBER_ATTEMPTS = 5;

const refuse = (status: number, code: OrderErrorCode, message: string, details?: unknown) =>
  new HttpError(status, code, message, details);

// ─── Checks ─────────────────────────────────────────────────────────────────

/** The delivery date and slot must still be bookable at `clock`. */
function checkDelivery(date: IsoDate, slotId: string, clock: ShopClock, rules: DeliveryRules) {
  if (date === clock.date && !isSameDayOpen(clock, rules)) {
    throw refuse(409, 'CUTOFF_PASSED', 'Same-day delivery is closed for today.');
  }
  const day = getDeliveryDays(clock, rules).find((candidate) => candidate.date === date);
  if (!day || rules.closedDays.includes(day.weekday)) {
    throw refuse(409, 'DATE_UNAVAILABLE', 'This delivery date cannot be booked.');
  }
  // Inactive slots are not in `rules.timeSlots`, so they come out as unknown here.
  const slot = getSlotsFor(date, clock, rules).find((candidate) => candidate.id === slotId);
  if (!slot?.available) {
    throw refuse(409, 'SLOT_UNAVAILABLE', 'This time slot is no longer available.');
  }
  return slot;
}

/** A line priced from the database, with what the order snapshots need. */
type PricedOrderLine = {
  productId: string;
  size: VariantSize;
  quantity: number;
  unitPrice: Money;
  addOns: { id: string; name: Localized; price: Money }[];
  name: Localized;
  variantLabel: Localized;
  imageUrl: string | null;
};

/** Loads the products, checks every line, and prices it from the database. */
async function priceLines(lines: OrderInput['lines']): Promise<PricedOrderLine[]> {
  const products = await prisma.product.findMany({
    where: { id: { in: [...new Set(lines.map((line) => line.productId))] } },
    include: {
      translations: true,
      variants: { include: { translations: true } },
      images: { orderBy: { position: 'asc' }, take: 1 },
      addOns: { include: { addOn: { include: { translations: true } } } },
    },
  });
  const byId = new Map(products.map((product) => [product.id, product]));

  return lines.map((line) => {
    const { productId } = line;
    const product = byId.get(productId);
    if (!product?.active || !product.inStock) {
      throw refuse(409, 'PRODUCT_UNAVAILABLE', 'A product is no longer available.', { productId });
    }

    const variant = product.variants.find(
      (candidate) => candidate.size === line.size.toUpperCase(),
    );
    if (!variant) {
      throw refuse(422, 'VARIANT_UNAVAILABLE', 'This size does not exist for the product.', {
        productId,
        size: line.size,
      });
    }

    // The same add-on twice is charged once.
    const addOns = [...new Set(line.addOnIds)].map((addOnId) => {
      const link = product.addOns.find((candidate) => candidate.addOnId === addOnId);
      if (!link?.addOn.active) {
        throw refuse(422, 'ADD_ON_UNAVAILABLE', 'This add-on is not offered with the product.', {
          productId,
          addOnId,
        });
      }
      const { addOn } = link;
      return {
        id: addOn.id,
        name: toLocalized(addOn.translations, (t) => t.name),
        price: { amount: addOn.price, currency: addOn.currency },
      };
    });

    return {
      productId,
      size: line.size,
      quantity: line.quantity,
      unitPrice: { amount: variant.price, currency: variant.currency },
      addOns,
      name: toLocalized(product.translations, (t) => t.name),
      variantLabel: toLocalized(variant.translations, (t) => t.label),
      imageUrl: product.images[0]?.url ?? null,
    };
  });
}

// ─── Reading an order back ──────────────────────────────────────────────────

const orderInclude = {
  customer: true,
  items: {
    orderBy: { id: 'asc' },
    include: {
      addOns: { orderBy: { id: 'asc' } },
      product: { select: { translations: true, _count: { select: { variants: true } } } },
    },
  },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

/** One text in both languages: snapshots keep the name in the language the customer ordered in. */
const same = (text: string): Localized => ({ fr: text, en: text });

/** A stored order in the shape the storefront's confirmation page renders. */
function toOrder(row: OrderRow): Order {
  const money = (amount: number) => ({ amount, currency: row.currency });
  const lines: CartLine[] = row.items.map((item) => {
    const size = item.variantSize.toLowerCase() as VariantSize;
    const addOns = item.addOns.map((addOn) => ({
      id: addOn.addOnId ?? '',
      name: same(addOn.name),
      price: money(addOn.price),
    }));
    const slug = item.product?.translations.find((t) => t.locale === row.locale)?.slug ?? '';
    return {
      key: cartLineKey(
        item.productId ?? '',
        size,
        addOns.map((addOn) => addOn.id),
      ),
      productId: item.productId ?? '',
      slug,
      name: same(item.productName),
      image: { src: item.imageUrl ?? '', alt: same(item.productName) },
      size,
      // A deleted product's sizes are unknown: show the size to be safe.
      showSize: (item.product?._count.variants ?? 2) > 1,
      unitPrice: money(item.unitPrice),
      addOns,
      quantity: item.quantity,
    };
  });

  return {
    number: row.number,
    createdAt: row.createdAt.toISOString(),
    locale: row.locale,
    paymentMethod: 'cod',
    // Cash on delivery: paid when the flowers arrive.
    paymentStatus: 'pending',
    customer: {
      fullName: row.customer.name,
      phone: row.customer.phone,
      email: row.customer.email ?? undefined,
    },
    delivery: {
      date: row.deliveryDate.toISOString().slice(0, 10),
      slot: {
        id: row.timeSlotKey,
        start: row.timeSlotStart as Order['delivery']['slot']['start'],
        end: row.timeSlotEnd as Order['delivery']['slot']['end'],
      },
      recipient: { name: row.recipientName, phone: row.recipientPhone },
      address: row.address,
      instructions: row.deliveryInstructions ?? undefined,
      giftMessage: row.giftMessage ?? undefined,
      anonymous: row.anonymous,
    },
    lines,
    subtotal: money(row.subtotal),
    deliveryFee: money(row.deliveryFee),
    total: money(row.total),
  };
}

const loadOrder = async (where: Prisma.OrderWhereUniqueInput) =>
  prisma.order.findUnique({ where, include: orderInclude });

/** The earlier order for a reused key, or a refusal when the key came with a different order. */
function replay(row: OrderRow, requestHash: string): PlaceOrderResult {
  if (row.requestHash !== requestHash) {
    throw refuse(
      422,
      'IDEMPOTENCY_KEY_REUSED',
      'This idempotency key was already used for a different order.',
    );
  }
  return { order: toOrder(row), replayed: true };
}

/**
 * True for a unique-constraint violation on Order.`field`. With the pg driver
 * adapter, Prisma 7 reports the constraint's name (e.g. "Order_number_key") in
 * error.meta.driverAdapterError rather than a list of fields.
 */
function isDuplicate(error: unknown, field: 'number' | 'idempotencyKey'): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    JSON.stringify(error.meta ?? {}).includes(`"Order_${field}_key"`)
  );
}

// ─── Placing an order ───────────────────────────────────────────────────────

/**
 * Validates, checks and prices an order, then saves it in one transaction
 * (customer, order, items with snapshots, first status). `body` is the raw
 * request body: it is validated here because the recipient's phone rule is a
 * shop setting stored in the database.
 */
export async function placeOrder(
  body: unknown,
  idempotencyKey: string | undefined,
  options: PlaceOrderOptions = {},
): Promise<PlaceOrderResult> {
  const { now = new Date(), generateNumber = generateOrderNumber } = options;
  const settings = await getPublicSettings();
  const input = orderInputSchema(settings.localPhonePattern).parse(body);
  // What makes the order: the total the customer saw is left out, so a retry
  // after a price change still matches.
  const requestHash = fingerprint({ ...input, expectedTotal: undefined });

  if (idempotencyKey) {
    const earlier = await loadOrder({ idempotencyKey });
    if (earlier) return replay(earlier, requestHash);
  }

  const { delivery: details, customer, locale } = input;
  const clock = shopClock(settings.timeZone, now);
  const slot = checkDelivery(details.date, details.slotId, clock, settings.delivery);
  const lines = await priceLines(input.lines);
  const totals = priceOrder(lines, settings.currency, settings.delivery);
  if (input.expectedTotal && !isSameMoney(input.expectedTotal, totals.total)) {
    throw refuse(409, 'PRICE_CHANGED', 'Prices changed since the cart was shown.', {
      total: totals.total,
    });
  }

  const text = (value: Localized) => value[locale as Locale];
  // Ends by returning the order or by throwing (the last attempt rethrows).
  for (let attempt = 1; ; attempt += 1) {
    try {
      const { id } = await prisma.$transaction(async (tx) => {
        // The phone identifies a returning customer; name and email follow their latest order.
        const { id: customerId } = await tx.customer.upsert({
          where: { phone: customer.phone },
          create: { name: customer.fullName, phone: customer.phone, email: customer.email || null },
          update: { name: customer.fullName, ...(customer.email && { email: customer.email }) },
        });
        return tx.order.create({
          select: { id: true },
          data: {
            number: generateNumber(clock.date),
            idempotencyKey: idempotencyKey ?? null,
            requestHash,
            customerId,
            recipientName: details.recipientName,
            recipientPhone: details.recipientPhone,
            address: details.address,
            deliveryInstructions: details.instructions || null,
            deliveryDate: new Date(`${details.date}T00:00:00Z`),
            timeSlotKey: slot.id,
            timeSlotStart: slot.start,
            timeSlotEnd: slot.end,
            giftMessage: details.giftMessage || null,
            anonymous: details.anonymous,
            subtotal: totals.subtotal.amount,
            deliveryFee: totals.deliveryFee.amount,
            total: totals.total.amount,
            currency: totals.total.currency,
            locale,
            items: {
              create: lines.map((line) => ({
                productId: line.productId,
                productName: text(line.name),
                imageUrl: line.imageUrl,
                variantSize: line.size.toUpperCase() as Uppercase<VariantSize>,
                variantLabel: text(line.variantLabel),
                unitPrice: line.unitPrice.amount,
                quantity: line.quantity,
                lineTotal: lineTotal(line).amount,
                addOns: {
                  create: line.addOns.map((addOn) => ({
                    addOnId: addOn.id,
                    name: text(addOn.name),
                    price: addOn.price.amount,
                  })),
                },
              })),
            },
            statusHistory: { create: { toStatus: 'PENDING', note: 'Order placed' } },
          },
        });
      });

      const order = toOrder((await loadOrder({ id }))!);
      // Saved: tell the shop and the customer. Not awaited, and it never rejects,
      // so a slow or failing email can't delay or fail the order.
      void notifyNewOrder(order, id);
      return { order, replayed: false };
    } catch (error) {
      // The same key sent twice at once: the other request saved it first.
      if (idempotencyKey && isDuplicate(error, 'idempotencyKey')) {
        const earlier = await loadOrder({ idempotencyKey });
        if (earlier) return replay(earlier, requestHash);
      }
      if (isDuplicate(error, 'number') && attempt < NUMBER_ATTEMPTS) continue;
      throw error;
    }
  }
}

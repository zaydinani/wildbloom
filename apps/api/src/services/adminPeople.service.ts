import {
  type AdminCustomerDetail,
  type AdminCustomerList,
  type AdminCustomerListItem,
  type AdminCustomerListQuery,
  type AdminUser,
  type CreateUserInput,
  type UpdateUserInput,
} from '@wildbloom/shared';
import { Prisma } from '../generated/prisma/client';
import { HttpError } from '../lib/httpError';
import { hashPassword } from '../lib/password';
import { prisma } from '../lib/prisma';
import { serializable } from '../lib/serializable';
import { orderListInclude, toOrderListItem } from './adminOrder.service';
import { getPublicSettings } from './settings.service';

/*
 * Customers (STAFF and OWNER, read only: they come from checkout) and
 * dashboard users (OWNER only).
 */

// ─── Customers ──────────────────────────────────────────────────────────────

type CustomerAggregateRow = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  createdAt: Date;
  orderCount: number;
  totalSpent: bigint;
  lastOrderAt: Date | null;
};

/** Whitelisted ORDER BY columns (never interpolate the query string itself). */
const customerSortColumn = {
  name: Prisma.sql`c."name"`,
  createdAt: Prisma.sql`c."createdAt"`,
  orderCount: Prisma.sql`"orderCount"`,
  lastOrderAt: Prisma.sql`"lastOrderAt"`,
} as const;

function customerSearch(q: string | undefined): {
  where: Prisma.CustomerWhereInput;
  sql: Prisma.Sql;
} {
  if (!q) return { where: {}, sql: Prisma.sql`TRUE` };
  const digits = q.replace(/\D/g, '');
  const like = `%${q.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
  const byPhone = digits.length >= 3;
  return {
    where: {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        ...(byPhone ? [{ phone: { contains: digits } }] : []),
      ],
    },
    sql: Prisma.sql`(c."name" ILIKE ${like} OR c."email" ILIKE ${like}${
      byPhone ? Prisma.sql` OR c."phone" LIKE ${`%${digits}%`}` : Prisma.empty
    })`,
  };
}

const toCustomer = (row: CustomerAggregateRow, currency: string): AdminCustomerListItem => ({
  id: row.id,
  name: row.name,
  phone: row.phone,
  email: row.email,
  orderCount: Number(row.orderCount),
  totalSpent: { amount: Number(row.totalSpent), currency },
  lastOrderAt: row.lastOrderAt ? row.lastOrderAt.toISOString() : null,
  createdAt: row.createdAt.toISOString(),
});

function customerAggregate(filter: Prisma.Sql) {
  return Prisma.sql`
    SELECT c."id", c."name", c."phone", c."email", c."createdAt",
      COUNT(o."id")::int AS "orderCount",
      COALESCE(SUM(o."total") FILTER (WHERE o."status" <> 'CANCELLED'), 0)::bigint AS "totalSpent",
      MAX(o."createdAt") AS "lastOrderAt"
    FROM "Customer" c
    LEFT JOIN "Order" o ON o."customerId" = c."id"
    WHERE ${filter}
    GROUP BY c."id"`;
}

export async function listCustomers(query: AdminCustomerListQuery): Promise<AdminCustomerList> {
  const { currency } = await getPublicSettings();
  const search = customerSearch(query.q);
  const direction = query.dir === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  const [rows, total] = await Promise.all([
    prisma.$queryRaw<CustomerAggregateRow[]>`
      ${customerAggregate(search.sql)}
      ORDER BY ${customerSortColumn[query.sort]} ${direction} NULLS LAST, c."id" ASC
      LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`,
    prisma.customer.count({ where: search.where }),
  ]);
  return {
    items: rows.map((row) => toCustomer(row, currency)),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getCustomer(id: string): Promise<AdminCustomerDetail> {
  const { currency } = await getPublicSettings();
  const [row] = await prisma.$queryRaw<CustomerAggregateRow[]>`
    ${customerAggregate(Prisma.sql`c."id" = ${id}`)}`;
  if (!row) throw new HttpError(404, 'CUSTOMER_NOT_FOUND', 'No customer with this id.');
  const orders = await prisma.order.findMany({
    where: { customerId: id },
    orderBy: { createdAt: 'desc' },
    include: orderListInclude,
  });
  return { ...toCustomer(row, currency), orders: orders.map(toOrderListItem) };
}

// ─── Users ──────────────────────────────────────────────────────────────────

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
} as const;
type UserRow = Prisma.UserGetPayload<{ select: typeof userSelect }>;

const toUser = (row: UserRow): AdminUser => ({ ...row, createdAt: row.createdAt.toISOString() });

const userNotFound = () => new HttpError(404, 'USER_NOT_FOUND', 'No user with this id.');

export async function listUsers(): Promise<AdminUser[]> {
  const rows = await prisma.user.findMany({
    select: userSelect,
    orderBy: [{ active: 'desc' }, { role: 'asc' }, { name: 'asc' }],
  });
  return rows.map(toUser);
}

export async function createUser(input: CreateUserInput): Promise<AdminUser> {
  try {
    const row = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        role: input.role,
        passwordHash: await hashPassword(input.password),
      },
      select: userSelect,
    });
    return toUser(row);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'EMAIL_TAKEN', 'Another user has this email.');
    }
    throw error;
  }
}

/**
 * Name, role or active. You can't change your own role or switch yourself
 * off, and the last active OWNER must stay an active OWNER (or nobody could
 * manage the shop's settings and users any more).
 */
export async function updateUser(
  actorId: string,
  id: string,
  input: UpdateUserInput,
): Promise<AdminUser> {
  if (id === actorId && (input.role !== undefined || input.active !== undefined)) {
    throw new HttpError(409, 'CANNOT_CHANGE_SELF', 'You cannot change your own role or access.');
  }
  // Serializable: two owners demoting each other at the same time can't both succeed.
  const row = await serializable(async (tx) => {
    const current = await tx.user.findUnique({ where: { id }, select: userSelect });
    if (!current) throw userNotFound();
    const losesOwner =
      current.role === 'OWNER' &&
      current.active &&
      (input.role === 'STAFF' || input.active === false);
    if (losesOwner) {
      const owners = await tx.user.count({
        where: { role: 'OWNER', active: true, id: { not: id } },
      });
      if (owners === 0) {
        throw new HttpError(409, 'LAST_OWNER', 'The shop needs at least one active owner.');
      }
    }
    return tx.user.update({
      where: { id },
      data: {
        ...input,
        // Switching someone off ends their sessions at once (requireAuth also checks `active`).
        ...(input.active === false && { passwordChangedAt: new Date() }),
      },
      select: userSelect,
    });
  });
  return toUser(row);
}

/** An owner sets a new password for someone; their open sessions end. */
export async function resetUserPassword(id: string, password: string): Promise<void> {
  try {
    await prisma.user.update({
      where: { id },
      data: { passwordHash: await hashPassword(password), passwordChangedAt: new Date() },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw userNotFound();
    }
    throw error;
  }
}

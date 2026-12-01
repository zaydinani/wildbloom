import { defaultLocale, type Order } from '@wildbloom/shared';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { mail } from '../lib/mail';
import { customerOrderEmail, ownerOrderEmail } from '../lib/mail/orderEmails';
import { prisma } from '../lib/prisma';

/*
 * Tells the shop (and the customer) about a new order: a structured log line,
 * an email to the shop and, when the customer gave an email, a confirmation.
 *
 * Runs only after the order is saved, and never throws: a failed or slow email
 * must never fail or delay an order. The log line carries no contact details
 * or address (logs are often shipped elsewhere).
 */

/** The dashboard page of an order, in `locale` (French has no prefix). */
export function dashboardOrderUrl(orderId: string, locale = defaultLocale): string {
  const origin = env.WEB_ORIGIN.replace(/\/$/, '');
  const prefix = locale === defaultLocale ? '' : `/${locale}`;
  return `${origin}${prefix}/admin/orders/${encodeURIComponent(orderId)}`;
}

/** Sends both emails. Errors are logged; the promise always resolves. */
export async function sendOrderEmails(order: Order, orderId: string): Promise<void> {
  try {
    const settings = await prisma.storeSettings.findUnique({
      where: { id: 1 },
      select: { shopName: true, email: true, orderEmail: true, phone: true },
    });
    if (!settings) return;

    const jobs: Promise<void>[] = [
      mail.send({
        to: settings.orderEmail ?? settings.email,
        // The shop reads its emails in its main language.
        ...ownerOrderEmail(order, {
          locale: defaultLocale,
          dashboardUrl: dashboardOrderUrl(orderId),
        }),
      }),
    ];
    if (order.customer.email) {
      jobs.push(
        mail.send({
          to: order.customer.email,
          ...customerOrderEmail(order, {
            name: settings.shopName,
            email: settings.email,
            phone: settings.phone,
          }),
        }),
      );
    }

    const results = await Promise.allSettled(jobs);
    for (const result of results) {
      if (result.status === 'rejected') {
        logger.warn(
          { err: result.reason, orderNumber: order.number },
          'Could not send an order email',
        );
      }
    }
  } catch (error) {
    logger.warn({ err: error, orderNumber: order.number }, 'Could not prepare the order emails');
  }
}

/**
 * Called by checkout once the order is saved. Returns at once; the emails go
 * out in the background (the customer's confirmation page doesn't wait).
 */
export function notifyNewOrder(order: Order, orderId: string): Promise<void> {
  try {
    logger.info(
      {
        event: 'order.created',
        orderNumber: order.number,
        total: order.total,
        deliveryDate: order.delivery.date,
        timeSlot: order.delivery.slot.id,
        items: order.lines.reduce((sum, line) => sum + line.quantity, 0),
        locale: order.locale,
      },
      'New order',
    );
  } catch {
    // Logging failed: carry on with the emails.
  }
  return sendOrderEmails(order, orderId);
}

import { idempotencyKeySchema } from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { z } from 'zod';
import * as orders from '../services/order.service';

const headersSchema = z.object({ 'idempotency-key': idempotencyKeySchema.optional() });

/**
 * POST /api/orders. 201 with the new order, or 200 with the earlier one when
 * the Idempotency-Key was already used for the same order.
 */
export const placeOrder: RequestHandler = async (request, response) => {
  const { 'idempotency-key': idempotencyKey } = headersSchema.parse(request.headers);
  const { order, replayed } = await orders.placeOrder(request.body, idempotencyKey);
  if (replayed) response.set('Idempotent-Replayed', 'true');
  response.status(replayed ? 200 : 201).json({ order });
};

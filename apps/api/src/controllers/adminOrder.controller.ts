import {
  adminOrderListQuerySchema,
  idParamsSchema,
  orderNotesSchema,
  orderStatusUpdateSchema,
} from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth';
import { validated } from '../middleware/validate';
import * as orders from '../services/adminOrder.service';

export const listSchemas = { query: adminOrderListQuerySchema };
export const detailSchemas = { params: idParamsSchema };
export const statusSchemas = { params: idParamsSchema, body: orderStatusUpdateSchema };
export const notesSchemas = { params: idParamsSchema, body: orderNotesSchema };

export const listOrders: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof listSchemas>(response);
  response.json(await orders.listOrders(query));
};

export const getOrder: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof detailSchemas>(response);
  response.json({ order: await orders.getOrderDetail(params.id) });
};

export const changeStatus: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof statusSchemas>(response);
  const user = currentUser(response);
  response.json({ order: await orders.changeOrderStatus(params.id, body, user.id) });
};

export const updateNotes: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof notesSchemas>(response);
  response.json({ order: await orders.updateOrderNotes(params.id, body.notes) });
};

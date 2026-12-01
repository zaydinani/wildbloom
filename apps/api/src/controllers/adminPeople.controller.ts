import {
  adminCustomerListQuerySchema,
  createUserSchema,
  idParamsSchema,
  resetPasswordSchema,
  updateUserSchema,
} from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { currentUser } from '../middleware/auth';
import { validated } from '../middleware/validate';
import * as people from '../services/adminPeople.service';
import { getStats } from '../services/adminStats.service';

export const idSchemas = { params: idParamsSchema };
export const customerListSchemas = { query: adminCustomerListQuerySchema };
export const createUserSchemas = { body: createUserSchema };
export const updateUserSchemas = { params: idParamsSchema, body: updateUserSchema };
export const resetPasswordSchemas = { params: idParamsSchema, body: resetPasswordSchema };

export const stats: RequestHandler = async (_request, response) => {
  response.json(await getStats());
};

export const listCustomers: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof customerListSchemas>(response);
  response.json(await people.listCustomers(query));
};

export const getCustomer: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof idSchemas>(response);
  response.json({ customer: await people.getCustomer(params.id) });
};

export const listUsers: RequestHandler = async (_request, response) => {
  response.json({ items: await people.listUsers() });
};

export const createUser: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof createUserSchemas>(response);
  response.status(201).json({ user: await people.createUser(body) });
};

export const updateUser: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof updateUserSchemas>(response);
  response.json({ user: await people.updateUser(currentUser(response).id, params.id, body) });
};

export const resetPassword: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof resetPasswordSchemas>(response);
  await people.resetUserPassword(params.id, body.password);
  response.status(204).end();
};

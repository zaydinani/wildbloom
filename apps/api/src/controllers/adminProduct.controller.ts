import {
  adminProductListQuerySchema,
  idParamsSchema,
  productInputSchema,
  productQuickUpdateSchema,
} from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate';
import * as products from '../services/adminProduct.service';

export const listSchemas = { query: adminProductListQuerySchema };
export const idSchemas = { params: idParamsSchema };
export const createSchemas = { body: productInputSchema };
export const updateSchemas = { params: idParamsSchema, body: productInputSchema };
export const quickSchemas = { params: idParamsSchema, body: productQuickUpdateSchema };

export const listProducts: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof listSchemas>(response);
  response.json(await products.listProducts(query));
};

export const getProduct: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof idSchemas>(response);
  response.json({ product: await products.getProduct(params.id) });
};

export const createProduct: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof createSchemas>(response);
  response.status(201).json({ product: await products.createProduct(body) });
};

export const updateProduct: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof updateSchemas>(response);
  response.json({ product: await products.updateProduct(params.id, body) });
};

export const quickUpdateProduct: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof quickSchemas>(response);
  response.json({ product: await products.quickUpdateProduct(params.id, body) });
};

export const deleteProduct: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof idSchemas>(response);
  await products.deleteProduct(params.id);
  response.status(204).end();
};

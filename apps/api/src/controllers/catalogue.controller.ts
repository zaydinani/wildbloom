import {
  localeQuerySchema,
  productListQuerySchema,
  productSlugParamsSchema,
} from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate';
import * as catalogue from '../services/catalogue.service';

export const productListSchemas = { query: productListQuerySchema };
export const productDetailSchemas = { params: productSlugParamsSchema, query: localeQuerySchema };
export const localeSchemas = { query: localeQuerySchema };

export const listProducts: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof productListSchemas>(response);
  response.json(await catalogue.listProducts(query));
};

export const getProduct: RequestHandler = async (_request, response) => {
  const { params, query } = validated<typeof productDetailSchemas>(response);
  response.json(await catalogue.getProductDetail(params.slug, query.locale));
};

export const listCategories: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof localeSchemas>(response);
  response.json({ items: await catalogue.listCategories(query.locale) });
};

export const listOccasions: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof localeSchemas>(response);
  response.json({ items: await catalogue.listOccasions(query.locale) });
};

export const listAddOns: RequestHandler = async (_request, response) => {
  response.json({ items: await catalogue.listAddOns() });
};

export const listFlowerTypes: RequestHandler = async (_request, response) => {
  response.json({ items: await catalogue.listFlowerTypes() });
};

export const listColors: RequestHandler = async (_request, response) => {
  response.json({ items: await catalogue.listColors() });
};

import {
  addOnInputSchema,
  idParamsSchema,
  taxonomyInputSchema,
  type TaxonomyKind,
} from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { z } from 'zod';
import { validated } from '../middleware/validate';
import * as catalog from '../services/adminCatalog.service';

export const idSchemas = { params: idParamsSchema };
export const taxonomyBodySchemas = { body: taxonomyInputSchema };
export const taxonomyUpdateSchemas = { params: idParamsSchema, body: taxonomyInputSchema };
export const addOnBodySchemas = { body: addOnInputSchema };
export const addOnUpdateSchemas = { params: idParamsSchema, body: addOnInputSchema };
export const addOnActiveSchemas = {
  params: idParamsSchema,
  body: z.object({ active: z.boolean() }),
};

/** Handlers for categories or occasions (same shape, separate tables). */
export function taxonomyHandlers(kind: TaxonomyKind) {
  const list: RequestHandler = async (_request, response) => {
    response.json({ items: await catalog.listTaxonomy(kind) });
  };
  const get: RequestHandler = async (_request, response) => {
    const { params } = validated<typeof idSchemas>(response);
    response.json({ item: await catalog.getTaxonomyItem(kind, params.id) });
  };
  const create: RequestHandler = async (_request, response) => {
    const { body } = validated<typeof taxonomyBodySchemas>(response);
    response.status(201).json({ item: await catalog.createTaxonomyItem(kind, body) });
  };
  const update: RequestHandler = async (_request, response) => {
    const { params, body } = validated<typeof taxonomyUpdateSchemas>(response);
    response.json({ item: await catalog.updateTaxonomyItem(kind, params.id, body) });
  };
  const remove: RequestHandler = async (_request, response) => {
    const { params } = validated<typeof idSchemas>(response);
    await catalog.deleteTaxonomyItem(kind, params.id);
    response.status(204).end();
  };
  return { list, get, create, update, remove };
}

export const listAddOns: RequestHandler = async (_request, response) => {
  response.json({ items: await catalog.listAddOns() });
};

export const getAddOn: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof idSchemas>(response);
  response.json({ item: await catalog.getAddOn(params.id) });
};

export const createAddOn: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof addOnBodySchemas>(response);
  response.status(201).json({ item: await catalog.createAddOn(body) });
};

export const updateAddOn: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof addOnUpdateSchemas>(response);
  response.json({ item: await catalog.updateAddOn(params.id, body) });
};

export const setAddOnActive: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof addOnActiveSchemas>(response);
  response.json({ item: await catalog.setAddOnActive(params.id, body.active) });
};

export const deleteAddOn: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof idSchemas>(response);
  await catalog.deleteAddOn(params.id);
  response.status(204).end();
};

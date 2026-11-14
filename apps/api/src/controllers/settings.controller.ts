import { deliverySlotsQuerySchema } from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate';
import * as settings from '../services/settings.service';

export const deliverySlotsSchemas = { query: deliverySlotsQuerySchema };

export const getSettings: RequestHandler = async (_request, response) => {
  response.json(await settings.getPublicSettings());
};

export const getDeliverySlots: RequestHandler = async (_request, response) => {
  const { query } = validated<typeof deliverySlotsSchemas>(response);
  response.json(await settings.getDeliveryAvailability(query.date));
};

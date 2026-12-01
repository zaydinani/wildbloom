import {
  deliveryRulesInputSchema,
  idParamsSchema,
  storeSettingsInputSchema,
  timeSlotInputSchema,
  timeSlotOrderSchema,
} from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { validated } from '../middleware/validate';
import * as settings from '../services/adminSettings.service';

export const idSchemas = { params: idParamsSchema };
export const rulesSchemas = { body: deliveryRulesInputSchema };
export const slotSchemas = { body: timeSlotInputSchema };
export const slotUpdateSchemas = { params: idParamsSchema, body: timeSlotInputSchema };
export const slotOrderSchemas = { body: timeSlotOrderSchema };
export const storeSchemas = { body: storeSettingsInputSchema };

export const getDelivery: RequestHandler = async (_request, response) => {
  response.json(await settings.getDeliverySettings());
};

export const updateDeliveryRules: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof rulesSchemas>(response);
  response.json(await settings.updateDeliveryRules(body));
};

export const createSlot: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof slotSchemas>(response);
  response.status(201).json({ slot: await settings.createTimeSlot(body) });
};

export const updateSlot: RequestHandler = async (_request, response) => {
  const { params, body } = validated<typeof slotUpdateSchemas>(response);
  response.json({ slot: await settings.updateTimeSlot(params.id, body) });
};

export const deleteSlot: RequestHandler = async (_request, response) => {
  const { params } = validated<typeof idSchemas>(response);
  await settings.deleteTimeSlot(params.id);
  response.status(204).end();
};

export const reorderSlots: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof slotOrderSchemas>(response);
  response.json({ slots: await settings.reorderTimeSlots(body.ids) });
};

export const getStore: RequestHandler = async (_request, response) => {
  response.json({ settings: await settings.getStoreSettings() });
};

export const updateStore: RequestHandler = async (_request, response) => {
  const { body } = validated<typeof storeSchemas>(response);
  response.json({ settings: await settings.updateStoreSettings(body) });
};

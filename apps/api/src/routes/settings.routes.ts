import { Router } from 'express';
import {
  deliverySlotsSchemas,
  getDeliverySlots,
  getSettings,
} from '../controllers/settings.controller';
import { cacheFor } from '../middleware/cache';
import { validate } from '../middleware/validate';

/** Public shop settings and delivery availability. */
export const settingsRoutes = Router();

settingsRoutes.get('/settings', cacheFor(300), getSettings);
// Short: availability changes with the clock (cutoff, lead time). Checkout re-checks anyway.
settingsRoutes.get(
  '/delivery/slots',
  cacheFor(30, 30),
  validate(deliverySlotsSchemas),
  getDeliverySlots,
);

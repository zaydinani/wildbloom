import { Router } from 'express';
import {
  changeStatus,
  detailSchemas,
  getOrder,
  listOrders,
  listSchemas,
  notesSchemas,
  statusSchemas,
  updateNotes,
} from '../controllers/adminOrder.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

/**
 * Everything under /api/admin: signed-in staff and owners only. Owner-only
 * routes add requireRole('OWNER'). Answers are per user: never cached.
 */
export const adminRoutes = Router();

adminRoutes.use(requireAuth, (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});

// Orders: STAFF and OWNER.
adminRoutes.get('/orders', validate(listSchemas), listOrders);
adminRoutes.get('/orders/:id', validate(detailSchemas), getOrder);
adminRoutes.patch('/orders/:id/status', validate(statusSchemas), changeStatus);
adminRoutes.patch('/orders/:id/notes', validate(notesSchemas), updateNotes);

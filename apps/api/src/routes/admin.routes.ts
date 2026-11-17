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
import * as productsController from '../controllers/adminProduct.controller';
import { uploadImage } from '../controllers/upload.controller';
import { requireAuth } from '../middleware/auth';
import { receiveImage } from '../middleware/upload';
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

// Products: STAFF and OWNER. Writes refresh the storefront's cached pages.
const p = productsController;
adminRoutes.get('/products', validate(p.listSchemas), p.listProducts);
adminRoutes.post('/products', validate(p.createSchemas), p.createProduct);
adminRoutes.get('/products/:id', validate(p.idSchemas), p.getProduct);
adminRoutes.put('/products/:id', validate(p.updateSchemas), p.updateProduct);
adminRoutes.patch('/products/:id', validate(p.quickSchemas), p.quickUpdateProduct);
adminRoutes.delete('/products/:id', validate(p.idSchemas), p.deleteProduct);

// Images: one JPEG, PNG or WebP per request.
adminRoutes.post('/uploads', receiveImage, uploadImage);

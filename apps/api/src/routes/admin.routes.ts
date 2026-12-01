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
import * as catalogController from '../controllers/adminCatalog.controller';
import * as peopleController from '../controllers/adminPeople.controller';
import * as productsController from '../controllers/adminProduct.controller';
import * as settingsController from '../controllers/adminSettings.controller';
import { uploadImage } from '../controllers/upload.controller';
import { requireAuth, requireRole } from '../middleware/auth';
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

// Overview numbers: STAFF and OWNER.
const people = peopleController;
adminRoutes.get('/stats', people.stats);

// Categories and occasions: STAFF and OWNER. One still used by products can't be deleted.
const c = catalogController;
for (const kind of ['categories', 'occasions'] as const) {
  const handlers = c.taxonomyHandlers(kind);
  adminRoutes.get(`/${kind}`, handlers.list);
  adminRoutes.post(`/${kind}`, validate(c.taxonomyBodySchemas), handlers.create);
  adminRoutes.get(`/${kind}/:id`, validate(c.idSchemas), handlers.get);
  adminRoutes.put(`/${kind}/:id`, validate(c.taxonomyUpdateSchemas), handlers.update);
  adminRoutes.delete(`/${kind}/:id`, validate(c.idSchemas), handlers.remove);
}

// Add-ons: STAFF and OWNER.
adminRoutes.get('/add-ons', c.listAddOns);
adminRoutes.post('/add-ons', validate(c.addOnBodySchemas), c.createAddOn);
adminRoutes.get('/add-ons/:id', validate(c.idSchemas), c.getAddOn);
adminRoutes.put('/add-ons/:id', validate(c.addOnUpdateSchemas), c.updateAddOn);
adminRoutes.patch('/add-ons/:id', validate(c.addOnActiveSchemas), c.setAddOnActive);
adminRoutes.delete('/add-ons/:id', validate(c.idSchemas), c.deleteAddOn);

// Customers: STAFF and OWNER, read only (they come from checkout).
adminRoutes.get('/customers', validate(people.customerListSchemas), people.listCustomers);
adminRoutes.get('/customers/:id', validate(people.idSchemas), people.getCustomer);

// Delivery and shop settings: OWNER only.
const s = settingsController;
const owner = requireRole('OWNER');
adminRoutes.get('/delivery', owner, s.getDelivery);
adminRoutes.put('/delivery', owner, validate(s.rulesSchemas), s.updateDeliveryRules);
adminRoutes.post('/delivery/slots', owner, validate(s.slotSchemas), s.createSlot);
// Before /:id, so "order" isn't read as an id.
adminRoutes.put('/delivery/slots/order', owner, validate(s.slotOrderSchemas), s.reorderSlots);
adminRoutes.put('/delivery/slots/:id', owner, validate(s.slotUpdateSchemas), s.updateSlot);
adminRoutes.delete('/delivery/slots/:id', owner, validate(s.idSchemas), s.deleteSlot);
adminRoutes.get('/settings', owner, s.getStore);
adminRoutes.put('/settings', owner, validate(s.storeSchemas), s.updateStore);

// Users: OWNER only.
adminRoutes.get('/users', owner, people.listUsers);
adminRoutes.post('/users', owner, validate(people.createUserSchemas), people.createUser);
adminRoutes.patch('/users/:id', owner, validate(people.updateUserSchemas), people.updateUser);
adminRoutes.post(
  '/users/:id/reset-password',
  owner,
  validate(people.resetPasswordSchemas),
  people.resetPassword,
);

import { Router } from 'express';
import {
  getProduct,
  listAddOns,
  listCategories,
  listColors,
  listFlowerTypes,
  listOccasions,
  listProducts,
  localeSchemas,
  productDetailSchemas,
  productListSchemas,
} from '../controllers/catalogue.controller';
import { cacheFor } from '../middleware/cache';
import { validate } from '../middleware/validate';

/** Public catalogue, read by the storefront. Same answer for everyone, so cacheable. */
export const catalogueRoutes = Router();

const cache = cacheFor(60);

catalogueRoutes.get('/products', cache, validate(productListSchemas), listProducts);
catalogueRoutes.get('/products/:slug', cache, validate(productDetailSchemas), getProduct);
catalogueRoutes.get('/categories', cache, validate(localeSchemas), listCategories);
catalogueRoutes.get('/occasions', cache, validate(localeSchemas), listOccasions);
catalogueRoutes.get('/add-ons', cache, validate(localeSchemas), listAddOns);
catalogueRoutes.get('/flower-types', cache, listFlowerTypes);
catalogueRoutes.get('/colors', cache, listColors);

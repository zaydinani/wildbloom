import { Router } from 'express';
import { placeOrder } from '../controllers/order.controller';
import { orderLimiter } from '../middleware/rateLimit';

export const orderRoutes = Router();

// The body is validated in the service: the recipient's phone rule is a shop setting.
orderRoutes.post('/', orderLimiter, placeOrder);

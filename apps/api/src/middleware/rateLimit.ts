import { rateLimit } from 'express-rate-limit';
import type { ErrorBody } from './errorHandler';

const message = (text: string): ErrorBody => ({
  error: { code: 'RATE_LIMITED', message: text },
});

/** Every /api request: generous, only stops runaway scripts. */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('Too many requests. Please try again in a few minutes.'),
});

/** Few attempts per visitor (IP) in 15 minutes. Each limiter counts on its own. */
const strict = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: message('Too many attempts. Please wait 15 minutes and try again.'),
  });

/** Login and password change: slows down password guessing. */
export const strictLimiter = strict();

/** Placing orders: slows down order spam, without eating into the login allowance. */
export const orderLimiter = strict();

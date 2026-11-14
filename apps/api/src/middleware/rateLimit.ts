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

/** For login and checkout routes: few attempts, to slow down password guessing and order spam. */
export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('Too many attempts. Please wait 15 minutes and try again.'),
});

import { Router } from 'express';
import {
  changePassword,
  changePasswordSchemas,
  login,
  loginSchemas,
  logout,
  me,
} from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { strictLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';

export const authRoutes = Router();

authRoutes.post('/login', strictLimiter, validate(loginSchemas), login);
authRoutes.post('/logout', logout);
authRoutes.get('/me', requireAuth, me);
// Rate limited too: it also checks a password.
authRoutes.post(
  '/change-password',
  strictLimiter,
  requireAuth,
  validate(changePasswordSchemas),
  changePassword,
);

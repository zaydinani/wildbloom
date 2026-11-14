import { changePasswordSchema, loginSchema } from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { clearSessionCookie, setSessionCookie } from '../lib/session';
import { currentUser } from '../middleware/auth';
import { validated } from '../middleware/validate';
import * as authService from '../services/auth.service';

export const loginSchemas = { body: loginSchema };
export const changePasswordSchemas = { body: changePasswordSchema };

export const login: RequestHandler = async (_request, response) => {
  const { email, password } = validated<typeof loginSchemas>(response).body;
  const user = await authService.login(email, password);
  setSessionCookie(response, user.id);
  response.json({ user });
};

export const logout: RequestHandler = (_request, response) => {
  clearSessionCookie(response);
  response.status(204).end();
};

export const me: RequestHandler = (_request, response) => {
  response.json({ user: currentUser(response) });
};

export const changePassword: RequestHandler = async (_request, response) => {
  const { currentPassword, newPassword } = validated<typeof changePasswordSchemas>(response).body;
  const user = currentUser(response);
  await authService.changePassword(user.id, currentPassword, newPassword);
  // The change signs out every older session; this one gets a fresh token.
  setSessionCookie(response, user.id);
  response.status(204).end();
};

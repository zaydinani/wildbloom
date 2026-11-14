import type { AuthUser, Role } from '@wildbloom/shared';
import type { RequestHandler, Response } from 'express';
import { HttpError } from '../lib/httpError';
import { readSessionToken, SESSION_COOKIE } from '../lib/session';
import { getSessionUser } from '../services/auth.service';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Express's own extension point.
  namespace Express {
    interface Locals {
      /** Set by requireAuth. */
      user?: AuthUser;
    }
  }
}

const unauthenticated = () => new HttpError(401, 'UNAUTHENTICATED', 'Please sign in.');

/**
 * Lets the request through only with a valid session cookie whose user still
 * exists and is active. The user is then available through `currentUser(response)`.
 */
export const requireAuth: RequestHandler = async (request, response, next) => {
  const claims = readSessionToken(request.cookies?.[SESSION_COOKIE]);
  const user = claims && (await getSessionUser(claims));
  if (!user) throw unauthenticated();
  response.locals.user = user;
  next();
};

/** Use after requireAuth. Owners pass every role check. */
export function requireRole(role: Role): RequestHandler {
  return (_request, response, next) => {
    const user = currentUser(response);
    if (user.role !== role && user.role !== 'OWNER') {
      throw new HttpError(403, 'FORBIDDEN', 'You do not have access to this.');
    }
    next();
  };
}

/** The signed-in user. Only valid behind requireAuth. */
export function currentUser(response: Response): AuthUser {
  const user = response.locals.user;
  if (!user) throw unauthenticated();
  return user;
}

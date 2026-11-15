import type { CookieOptions, Response } from 'express';
import jwt from 'jsonwebtoken';
import { SESSION_COOKIE } from '@wildbloom/shared';
import { env } from '../config/env';

/*
 * The dashboard session: a signed JWT holding only the user id, kept in an
 * httpOnly cookie so page scripts can never read it.
 */

export { SESSION_COOKIE } from '@wildbloom/shared';

const ALGORITHM = 'HS256';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  // Plain http is fine on localhost; production cookies only travel over https.
  secure: env.NODE_ENV === 'production',
  // Sent on top-level navigation from other sites but not on their cross-site POSTs (CSRF).
  sameSite: 'lax',
  path: '/',
  // Production with the API on a subdomain (api.shop.com): ".shop.com", so the
  // storefront's server also receives the cookie and can check the session.
  ...(env.COOKIE_DOMAIN && { domain: env.COOKIE_DOMAIN }),
};

export type SessionClaims = {
  userId: string;
  /** Seconds since the epoch. */
  issuedAt: number;
};

export function setSessionCookie(response: Response, userId: string): void {
  const token = jwt.sign({}, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN,
  });
  response.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: env.JWT_EXPIRES_IN * 1000 });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** The claims of a valid, unexpired token, or null for anything else. */
export function readSessionToken(token: unknown): SessionClaims | null {
  if (typeof token !== 'string' || token === '') return null;
  try {
    // Pinning the algorithm stops a forged token from choosing a weaker one.
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
    if (typeof payload === 'string' || !payload.sub || typeof payload.iat !== 'number') return null;
    return { userId: payload.sub, issuedAt: payload.iat };
  } catch {
    return null;
  }
}

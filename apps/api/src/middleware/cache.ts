import type { RequestHandler } from 'express';

/**
 * Lets browsers and CDNs reuse a public GET response for `seconds`, then serve
 * it stale for a while longer as they refresh it in the background. Only for
 * responses that are the same for every visitor.
 */
export function cacheFor(seconds: number, staleSeconds = seconds * 5): RequestHandler {
  const value = `public, max-age=${seconds}, stale-while-revalidate=${staleSeconds}`;
  return (_request, response, next) => {
    response.set('Cache-Control', value);
    next();
  };
}

import type { RequestHandler } from 'express';
import { HttpError } from '../lib/httpError';

/** Runs after every route: nothing matched. */
export const notFound: RequestHandler = (request) => {
  throw new HttpError(404, 'NOT_FOUND', `No route for ${request.method} ${request.path}.`);
};

import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { HttpError } from '../lib/httpError';
import { logger } from '../lib/logger';

export type ErrorBody = {
  error: { code: string; message: string; details?: unknown };
};

/** Errors thrown by express.json() carry a `type` and an HTTP status. */
function isBodyParserError(error: unknown): error is { type: string; status: number } {
  return typeof error === 'object' && error !== null && 'type' in error && 'status' in error;
}

/**
 * Every error leaves the API in the same shape. Express 5 forwards rejected
 * promises here too, so async handlers can simply throw.
 */
export const errorHandler: ErrorRequestHandler = (error, request, response, next) => {
  // Headers already sent: Express must close the connection itself.
  if (response.headersSent) return next(error);

  const send = (status: number, error: ErrorBody['error']) =>
    response.status(status).json({ error } satisfies ErrorBody);

  if (error instanceof z.ZodError) {
    // Field path → messages, e.g. { "customer.phone": ["phone"] }.
    const details: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const field = issue.path.join('.') || '_';
      (details[field] ??= []).push(issue.message);
    }
    return send(400, { code: 'VALIDATION_ERROR', message: 'Invalid request.', details });
  }

  if (error instanceof HttpError) {
    return send(error.status, {
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
    });
  }

  if (isBodyParserError(error)) {
    if (error.type === 'entity.too.large') {
      return send(413, { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' });
    }
    if (error.type === 'entity.parse.failed') {
      return send(400, { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' });
    }
  }

  logger.error({ err: error, method: request.method, url: request.originalUrl }, 'Unhandled error');
  // Never leak internals to clients in production.
  return send(500, {
    code: 'INTERNAL_ERROR',
    message:
      env.NODE_ENV === 'production' || !(error instanceof Error)
        ? 'Something went wrong.'
        : error.message,
  });
};

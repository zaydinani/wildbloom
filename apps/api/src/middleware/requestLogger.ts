import type { RequestHandler } from 'express';
import { logger } from '../lib/logger';

/** One log line per request, written when the response is finished. */
export const requestLogger: RequestHandler = (request, response, next) => {
  const start = process.hrtime.bigint();
  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info(
      {
        method: request.method,
        url: request.originalUrl,
        status: response.statusCode,
        durationMs: Math.round(durationMs),
      },
      'request',
    );
  });
  next();
};

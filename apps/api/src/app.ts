import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { generalLimiter } from './middleware/rateLimit';
import { requestLogger } from './middleware/requestLogger';
import { apiRoutes } from './routes';

/** Builds the app without listening, so tests can drive it with supertest. */
export function createApp(env: Env) {
  const app = express();

  // Behind Render or Railway, the visitor's IP is in X-Forwarded-For; rate limits need it.
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  // Only the storefront may call the API, with its cookies.
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (env.NODE_ENV !== 'test') app.use(requestLogger);

  app.use('/api', generalLimiter, apiRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

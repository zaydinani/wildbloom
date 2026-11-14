import { createApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { disconnectDatabase } from './services/database.service';

const server = createApp(env).listen(env.API_PORT, () => {
  logger.info(`API listening on http://localhost:${env.API_PORT} (${env.NODE_ENV})`);
});

// Let in-flight requests finish before exiting (deploys, Ctrl+C).
function shutdown(signal: NodeJS.Signals) {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    void disconnectDatabase().finally(() => process.exit(0));
  });
  // Don't hang forever on a stuck connection.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

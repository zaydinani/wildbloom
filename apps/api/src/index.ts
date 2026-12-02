import { createApp } from './app';
import { env } from './config/env';

/**
 * Entry point for serverless hosts (Vercel): they import the app and route
 * requests to it, so nothing listens on a port here. Locally and on
 * long-running hosts, src/server.ts starts it instead.
 */
export default createApp(env);

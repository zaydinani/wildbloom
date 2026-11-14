import type { RequestHandler } from 'express';
import { getHealth } from '../services/health.service';

/** 503 when the database is unreachable, so uptime monitors and hosts notice. */
export const health: RequestHandler = async (_request, response) => {
  const report = await getHealth();
  response.status(report.status === 'ok' ? 200 : 503).json(report);
};

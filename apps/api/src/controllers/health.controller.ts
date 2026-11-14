import type { RequestHandler } from 'express';
import { getHealth } from '../services/health.service';

export const health: RequestHandler = (_request, response) => {
  response.json(getHealth());
};

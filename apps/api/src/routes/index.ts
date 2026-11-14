import { Router } from 'express';
import { healthRoutes } from './health.routes';

/** Everything under /api. Each feature mounts its own router here. */
export const apiRoutes = Router();

apiRoutes.use('/health', healthRoutes);

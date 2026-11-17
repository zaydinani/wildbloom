import { Router } from 'express';
import { adminRoutes } from './admin.routes';
import { authRoutes } from './auth.routes';
import { catalogueRoutes } from './catalogue.routes';
import { healthRoutes } from './health.routes';
import { orderRoutes } from './order.routes';
import { settingsRoutes } from './settings.routes';

/** Everything under /api. Each feature mounts its own router here. */
export const apiRoutes = Router();

apiRoutes.use('/health', healthRoutes);
apiRoutes.use('/auth', authRoutes);
apiRoutes.use(catalogueRoutes);
apiRoutes.use(settingsRoutes);
apiRoutes.use('/orders', orderRoutes);
apiRoutes.use('/admin', adminRoutes);

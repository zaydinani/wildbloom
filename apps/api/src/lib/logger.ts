import { pino } from 'pino';
import { env } from '../config/env';

/** JSON logs, one line per event. Fields go first, message last: logger.info({ orderId }, 'Order placed'). */
export const logger = pino({ level: env.LOG_LEVEL });

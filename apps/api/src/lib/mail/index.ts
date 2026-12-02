import { env } from '../../config/env';
import { logger } from '../logger';
import { createConsoleMail } from './consoleMail';
import { createSmtpMail } from './smtpMail';
import type { MailProvider } from './types';

export type { MailMessage, MailProvider } from './types';

/** The provider chosen with MAIL_DRIVER. */
export const mail: MailProvider =
  env.MAIL_DRIVER === 'smtp'
    ? createSmtpMail({
        // The env check guarantees both when the driver is smtp.
        host: env.SMTP_HOST!,
        from: env.MAIL_FROM!,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        user: env.SMTP_USER,
        password: env.SMTP_PASSWORD,
      })
    : createConsoleMail(logger, env.NODE_ENV === 'production');

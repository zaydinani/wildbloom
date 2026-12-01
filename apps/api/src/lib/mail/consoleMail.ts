import type { Logger } from 'pino';
import type { MailProvider } from './types';

/**
 * Writes emails to the log instead of sending them (development, demos). In
 * production only the recipient and subject are logged: the body holds the
 * customer's address and phone, and logs are often shipped elsewhere.
 */
export function createConsoleMail(logger: Logger, production: boolean): MailProvider {
  return {
    name: 'console',
    async send({ to, subject, text }) {
      logger.info(
        { event: 'mail.console', to, subject, ...(production ? {} : { text }) },
        'Email not sent (MAIL_DRIVER=console)',
      );
    },
  };
}

/** One email, with a plain-text body and an HTML one. */
export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

/**
 * How emails leave the API, chosen with MAIL_DRIVER: `console` (default, writes
 * them to the log) or `smtp` (any SMTP provider, through nodemailer).
 */
export interface MailProvider {
  readonly name: string;
  send(message: MailMessage): Promise<void>;
}

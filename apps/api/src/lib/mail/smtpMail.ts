import { createTransport } from 'nodemailer';
import type { MailProvider } from './types';

export type SmtpOptions = {
  host: string;
  port: number;
  /** true only for port 465 (TLS from the start); 587 upgrades with STARTTLS. */
  secure: boolean;
  user?: string;
  password?: string;
  from: string;
};

/** Sends through any SMTP server (the shop's provider, Brevo, Mailgun, Postmark…). */
export function createSmtpMail(options: SmtpOptions): MailProvider {
  const transporter = createTransport({
    host: options.host,
    port: options.port,
    secure: options.secure,
    ...(options.user && { auth: { user: options.user, pass: options.password } }),
    // A slow mail server must not keep connections open for minutes.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return {
    name: 'smtp',
    async send({ to, subject, text, html }) {
      await transporter.sendMail({ from: options.from, to, subject, text, html });
    },
  };
}

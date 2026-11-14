/**
 * An error meant for the client. Throw it from a controller or service and the
 * error handler turns it into `{ error: { code, message, details? } }` with this status.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

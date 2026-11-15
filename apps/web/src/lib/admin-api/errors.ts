/** An error answer from the API: `{ error: { code, message, details? } }`. */
export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    /** The API's code (e.g. INVALID_CREDENTIALS), or UNAVAILABLE when it couldn't be reached. */
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AdminApiError';
  }
}

/** The API could not be reached, or no API address is configured. */
export const unavailable = (cause?: unknown) =>
  new AdminApiError(0, 'UNAVAILABLE', 'The Wildbloom API could not be reached.', cause);

/** Turns a failed response into an AdminApiError, whatever its body. */
export async function toApiError(response: Response): Promise<AdminApiError> {
  const body = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string; details?: unknown };
  } | null;
  return new AdminApiError(
    response.status,
    body?.error?.code ?? `HTTP_${response.status}`,
    body?.error?.message ?? response.statusText,
    body?.error?.details,
  );
}

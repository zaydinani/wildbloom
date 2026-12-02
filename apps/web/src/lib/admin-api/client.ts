import { toApiError, unavailable } from './errors';

/*
 * Browser-side calls to the API from the dashboard. The session lives in an
 * httpOnly cookie the API set: page scripts can't read it, `credentials:
 * 'include'` makes the browser send it (the API allows the storefront's origin
 * with credentials in its CORS settings).
 */

export type AdminClientOptions = {
  /** The API's public base URL, without a trailing slash. */
  apiUrl: string;
  /** The API is on the page's own domain: an empty apiUrl is then expected. */
  sameOrigin?: boolean;
  /** Called on 401 (session expired or signed out elsewhere), e.g. to go to the login page. */
  onUnauthenticated: () => void;
};

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type AdminClient = ReturnType<typeof createAdminClient>;

export function createAdminClient({
  apiUrl,
  sameOrigin = false,
  onUnauthenticated,
}: AdminClientOptions) {
  async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    // Empty apiUrl = same domain (Vercel); elsewhere it must be configured.
    if (!apiUrl && !sameOrigin) throw unavailable();
    let response: Response;
    try {
      response = await fetch(`${apiUrl}/api${path}`, {
        method,
        credentials: 'include',
        cache: 'no-store',
        // FormData (file uploads) sets its own multipart Content-Type with the boundary.
        headers:
          body === undefined || body instanceof FormData
            ? undefined
            : { 'Content-Type': 'application/json' },
        body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
      });
    } catch (error) {
      throw unavailable(error);
    }
    if (response.status === 401) onUnauthenticated();
    if (!response.ok) throw await toApiError(response);
    // 204 No Content (logout, password change…).
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    get: <T>(path: string) => request<T>('GET', path),
    post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
    patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
    put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
    delete: <T>(path: string) => request<T>('DELETE', path),
    /** Sends one file as multipart form data under the field name `file`. */
    upload: <T>(path: string, file: File) => {
      const form = new FormData();
      form.append('file', file);
      return request<T>('POST', path, form);
    },
  };
}

import { hasRole } from '@wildbloom/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminNav } from '@/config/adminNav';
import { loginFailure, validateLogin } from '@/features/admin/login';
import { AdminApiError, createAdminClient } from '@/lib/admin-api';

afterEach(() => vi.unstubAllGlobals());

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

describe('createAdminClient', () => {
  const setup = (response: Response | Error) => {
    const fetchMock = vi.fn(async () => {
      if (response instanceof Error) throw response;
      return response;
    });
    vi.stubGlobal('fetch', fetchMock);
    const onUnauthenticated = vi.fn();
    const client = createAdminClient({ apiUrl: 'http://api.test', onUnauthenticated });
    return { client, fetchMock, onUnauthenticated };
  };

  it('sends the session cookie and JSON, and returns the body', async () => {
    const { client, fetchMock } = setup(json(200, { ok: true }));
    await expect(client.post('/things', { name: 'x' })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://api.test/api/things');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include', cache: 'no-store' });
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(init.body).toBe('{"name":"x"}');
  });

  it('returns nothing for 204 No Content', async () => {
    const { client } = setup(json(204));
    await expect(client.post('/auth/logout')).resolves.toBeUndefined();
  });

  it('reports a 401 (session gone) and still throws it', async () => {
    const { client, onUnauthenticated } = setup(
      json(401, { error: { code: 'UNAUTHENTICATED', message: 'Please sign in.' } }),
    );
    await expect(client.get('/auth/me')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
    expect(onUnauthenticated).toHaveBeenCalledOnce();
  });

  it('turns API errors into AdminApiError with code and details', async () => {
    const { client, onUnauthenticated } = setup(
      json(400, { error: { code: 'VALIDATION_ERROR', message: 'Invalid', details: { a: ['x'] } } }),
    );
    const error = await client.patch('/things/1', {}).catch((caught) => caught);
    expect(error).toBeInstanceOf(AdminApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', details: { a: ['x'] } });
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('reports an unreachable API, or a missing address, as UNAVAILABLE', async () => {
    const { client } = setup(new TypeError('fetch failed'));
    await expect(client.get('/x')).rejects.toMatchObject({ code: 'UNAVAILABLE' });
    const noAddress = createAdminClient({ apiUrl: '', onUnauthenticated: () => {} });
    await expect(noAddress.get('/x')).rejects.toMatchObject({ code: 'UNAVAILABLE' });
  });
});

describe('login rules', () => {
  it('accepts a complete form and normalises nothing away', () => {
    expect(validateLogin({ email: 'owner@shop.test', password: 'secret' })).toEqual({});
  });

  it('names the missing or invalid fields with translation keys', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'email',
      password: 'required',
    });
    expect(validateLogin({ email: 'not-an-email', password: 'x' })).toEqual({ email: 'email' });
  });

  it('explains a failed login without revealing more than the API did', () => {
    const api = (code: string) => new AdminApiError(401, code, '');
    expect(loginFailure(api('INVALID_CREDENTIALS'))).toBe('INVALID_CREDENTIALS');
    expect(loginFailure(api('RATE_LIMITED'))).toBe('RATE_LIMITED');
    expect(loginFailure(api('INTERNAL_ERROR'))).toBe('UNAVAILABLE');
    expect(loginFailure(new TypeError('fetch failed'))).toBe('UNAVAILABLE');
  });
});

describe('dashboard menu by role', () => {
  const visibleTo = (role: 'OWNER' | 'STAFF') =>
    adminNav.filter((item) => hasRole({ role }, item.role)).map((item) => item.key);

  it('shows everything to the owner', () => {
    expect(visibleTo('OWNER')).toHaveLength(adminNav.length);
  });

  it('hides delivery, settings and users from staff', () => {
    expect(visibleTo('STAFF')).toEqual([
      'overview',
      'orders',
      'products',
      'categories',
      'occasions',
      'addOns',
      'customers',
    ]);
  });
});

import type { CookieOptions, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** Loads lib/session with a fresh environment and records the cookie it sets. */
async function setCookieWith(cookieDomain: string | undefined) {
  if (cookieDomain !== undefined) vi.stubEnv('COOKIE_DOMAIN', cookieDomain);
  vi.resetModules();
  const { setSessionCookie, clearSessionCookie } = await import('../src/lib/session');
  const calls: { name: string; options: CookieOptions }[] = [];
  const response = {
    cookie: (name: string, _value: string, options: CookieOptions) => calls.push({ name, options }),
    clearCookie: (name: string, options: CookieOptions) => calls.push({ name, options }),
  } as unknown as Response;
  setSessionCookie(response, 'user-1');
  clearSessionCookie(response);
  return calls;
}

describe('session cookie domain', () => {
  it('stays host-only by default (localhost shares cookies between ports)', async () => {
    const calls = await setCookieWith(undefined);
    expect(calls.map((call) => call.options.domain)).toEqual([undefined, undefined]);
  });

  it('uses COOKIE_DOMAIN when set, for setting and clearing alike', async () => {
    const calls = await setCookieWith('.shop.example');
    expect(calls.map((call) => [call.name, call.options.domain])).toEqual([
      ['wb_session', '.shop.example'],
      ['wb_session', '.shop.example'],
    ]);
    expect(calls[0]!.options).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
  });
});

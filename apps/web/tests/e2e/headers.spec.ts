import { expect, test } from '@playwright/test';

/*
 * Security headers sent with every page (Phase 13). They change nothing on
 * screen; this checks they are there and that the framework isn't advertised.
 */
for (const path of ['/', '/en/shop', '/admin/login']) {
  test(`security headers on ${path}`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
    expect(headers['x-powered-by']).toBeUndefined();
  });
}

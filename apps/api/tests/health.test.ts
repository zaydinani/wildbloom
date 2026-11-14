import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';

const app = createApp(env);

describe('GET /api/health', () => {
  it('reports the API is up, with its uptime', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok' });
    expect(response.body.uptime).toBeTypeOf('number');
    expect(Date.parse(response.body.timestamp)).not.toBeNaN();
  });

  it('sends security headers', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('allows the storefront origin, with credentials', async () => {
    const response = await request(app).get('/api/health').set('Origin', env.WEB_ORIGIN);
    expect(response.headers['access-control-allow-origin']).toBe(env.WEB_ORIGIN);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not allow other origins', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(response.headers['access-control-allow-origin']).not.toBe('https://evil.example');
  });

  it('reports the rate limit', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['ratelimit-policy']).toBeDefined();
  });
});

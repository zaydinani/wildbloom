import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '../src/app';
import { env, loadEnv } from '../src/config/env';
import { HttpError } from '../src/lib/httpError';
import { errorHandler } from '../src/middleware/errorHandler';
import { validate, validated } from '../src/middleware/validate';

const app = createApp(env);

/** A small app with routes that fail on purpose, behind the real error handler. */
function appWith(register: (router: express.Router) => void) {
  const testApp = express();
  testApp.use(express.json());
  const router = express.Router();
  register(router);
  testApp.use(router);
  testApp.use(errorHandler);
  return testApp;
}

describe('error responses from the API', () => {
  it('answers unknown routes with 404 in the error shape', async () => {
    const response = await request(app).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'No route for GET /api/does-not-exist.' },
    });
  });

  it('rejects malformed JSON with 400', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects bodies over the size limit with 413', async () => {
    const response = await request(app)
      .post('/api/health')
      .send({ text: 'x'.repeat(150 * 1024) });
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('errorHandler', () => {
  const schema = { body: z.object({ name: z.string().min(2, 'tooShort'), age: z.number() }) };
  const testApp = appWith((router) => {
    router.post('/people', validate(schema), (_request, response) => {
      response.json(validated<typeof schema>(response).body);
    });
    router.get('/teapot', () => {
      throw new HttpError(418, 'TEAPOT', 'I am a teapot.', { brew: 'tea' });
    });
    router.get('/async', async () => {
      throw new HttpError(409, 'CONFLICT', 'Already exists.');
    });
    router.get('/boom', () => {
      throw new Error('Database exploded');
    });
  });

  it('turns zod errors into 400 with field details', async () => {
    const response = await request(testApp).post('/people').send({ name: 'A' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.name).toEqual(['tooShort']);
    expect(response.body.error.details.age).toHaveLength(1);
  });

  it('passes valid, parsed input on to the handler', async () => {
    const response = await request(testApp).post('/people').send({ name: 'Salma', age: 30 });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ name: 'Salma', age: 30 });
  });

  it('uses the status, code, message and details of an HttpError', async () => {
    const response = await request(testApp).get('/teapot');
    expect(response.status).toBe(418);
    expect(response.body).toEqual({
      error: { code: 'TEAPOT', message: 'I am a teapot.', details: { brew: 'tea' } },
    });
  });

  it('catches errors thrown by async handlers', async () => {
    const response = await request(testApp).get('/async');
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('answers unexpected errors with 500', async () => {
    const response = await request(testApp).get('/boom');
    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
  });
});

describe('environment', () => {
  // The variables without a default.
  const required = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    JWT_SECRET: 'a-test-secret-that-is-at-least-32-chars',
  };

  it('fills in defaults', () => {
    expect(loadEnv(required)).toMatchObject({
      NODE_ENV: 'development',
      API_PORT: 4000,
      TRUST_PROXY: 0,
    });
  });

  it('ignores PORT locally, where it belongs to the storefront', () => {
    expect(loadEnv({ ...required, PORT: '3000' }).API_PORT).toBe(4000);
  });

  // Everything production asks for (strong secrets, https addresses).
  const production = {
    ...required,
    NODE_ENV: 'production',
    JWT_SECRET: 'Kf8wQ2zLm9VbX4cRt7YpN1dHs6JgE3uA',
    REVALIDATE_SECRET: 'rV9mK2xQ7tLp4WbN8cZs',
    WEB_ORIGIN: 'https://shop.example.com',
    API_PUBLIC_URL: 'https://api.shop.example.com',
  };

  it('uses the host’s PORT in production unless API_PORT is set', () => {
    expect(loadEnv({ ...production, PORT: '10000' }).API_PORT).toBe(10000);
    expect(loadEnv({ ...production, PORT: '10000', API_PORT: '4000' }).API_PORT).toBe(4000);
  });

  it('refuses to start with an invalid value, naming it', () => {
    expect(() => loadEnv({ API_PORT: 'eighty', WEB_ORIGIN: 'not a url' })).toThrow(
      /PORT[\s\S]*WEB_ORIGIN/,
    );
  });

  it('requires a PostgreSQL connection string', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({ DATABASE_URL: 'mysql://localhost/db' })).toThrow(/DATABASE_URL/);
  });

  it('reads an optional cookie domain, empty meaning unset', () => {
    expect(loadEnv(required).COOKIE_DOMAIN).toBeUndefined();
    expect(loadEnv({ ...required, COOKIE_DOMAIN: '' }).COOKIE_DOMAIN).toBeUndefined();
    expect(loadEnv({ ...required, COOKIE_DOMAIN: '.shop.example' }).COOKIE_DOMAIN).toBe(
      '.shop.example',
    );
    expect(() => loadEnv({ ...required, COOKIE_DOMAIN: 'not a domain' })).toThrow(/COOKIE_DOMAIN/);
  });

  it('reads the session length and checks the secret', () => {
    expect(loadEnv(required).JWT_EXPIRES_IN).toBe(7 * 86_400);
    expect(loadEnv({ ...required, JWT_EXPIRES_IN: '12h' }).JWT_EXPIRES_IN).toBe(12 * 3600);
    expect(() => loadEnv({ ...required, JWT_EXPIRES_IN: 'forever' })).toThrow(/JWT_EXPIRES_IN/);
    expect(() => loadEnv({ ...required, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
    const placeholder = { ...required, JWT_SECRET: 'replace-with-at-least-32-random-characters' };
    expect(loadEnv(placeholder).JWT_SECRET).toBe(placeholder.JWT_SECRET);
    expect(() => loadEnv({ ...placeholder, NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });
});

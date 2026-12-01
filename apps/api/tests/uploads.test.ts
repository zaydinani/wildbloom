import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';
import { detectImageType } from '../src/lib/imageType';
import { createLocalStorage } from '../src/lib/storage/localStorage';

const required = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'a-test-secret-that-is-at-least-32-chars',
};

describe('detectImageType', () => {
  const bytes = (...values: number[]) => Buffer.from([...values, ...new Array(16).fill(0)]);

  it('recognises JPEG, PNG and WebP by their first bytes', () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toEqual({
      mime: 'image/jpeg',
      extension: 'jpg',
    });
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toEqual({
      mime: 'image/png',
      extension: 'png',
    });
    const webp = Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.from([0x24, 0, 0, 0]),
      Buffer.from('WEBPVP8 '),
    ]);
    expect(detectImageType(webp)).toEqual({ mime: 'image/webp', extension: 'webp' });
  });

  it('refuses anything else, whatever the file is called', () => {
    expect(detectImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(detectImageType(Buffer.from('GIF89a......'))).toBeNull();
    expect(detectImageType(Buffer.from('RIFF....AVI LIST'))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe('local storage', () => {
  let directory = '';
  afterEach(() => rm(directory, { recursive: true, force: true }));

  it('saves under a random name in its folder and returns the public URL', async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'wildbloom-storage-'));
    const storage = createLocalStorage(path.join(directory, 'nested'), 'https://api.shop.test');
    const file = {
      bytes: Buffer.from('fake'),
      type: { mime: 'image/png', extension: 'png' },
    } as const;
    const first = await storage.save(file);
    const second = await storage.save(file);
    expect(first.url).toMatch(/^https:\/\/api\.shop\.test\/uploads\/[0-9a-f-]{36}\.png$/);
    expect(second.url).not.toBe(first.url);
    const name = first.url.split('/').pop()!;
    expect(await readFile(path.join(directory, 'nested', name), 'utf8')).toBe('fake');
  });
  it('deletes only its own files, by name, never outside its folder', async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'wildbloom-storage-'));
    const storage = createLocalStorage(directory, 'https://api.shop.test');
    const file = {
      bytes: Buffer.from('fake'),
      type: { mime: 'image/png', extension: 'png' },
    } as const;
    const { url } = await storage.save(file);
    const name = url.split('/').pop()!;

    expect(storage.owns(url)).toBe(true);
    expect(storage.owns('https://images.unsplash.com/photo.jpg')).toBe(false);
    expect(storage.owns('https://api.shop.test/uploads/../../.env')).toBe(false);
    expect(storage.owns('https://api.shop.test/uploads/notes.txt')).toBe(false);

    // Foreign or crafted URLs are ignored: nothing is touched.
    await storage.remove('https://api.shop.test/uploads/../secret.png');
    await storage.remove('https://elsewhere.test/uploads/' + name);
    expect(await readFile(path.join(directory, name), 'utf8')).toBe('fake');

    await storage.remove(url);
    await expect(readFile(path.join(directory, name))).rejects.toThrow();
    // Already gone: no error.
    await expect(storage.remove(url)).resolves.toBeUndefined();
  });
});

describe('upload and revalidation settings', () => {
  it('defaults to a 5 MB limit, the default folder and the storefront’s revalidate route', () => {
    const env = loadEnv({ ...required, WEB_ORIGIN: 'https://shop.test/' });
    expect(env).toMatchObject({
      UPLOAD_MAX_MB: 5,
      API_PUBLIC_URL: 'http://localhost:4000',
      WEB_REVALIDATE_URL: 'https://shop.test/api/revalidate',
    });
    expect(env.UPLOADS_DIR).toBeUndefined();
  });

  it('reads UPLOADS_DIR, and treats empty values as unset', () => {
    expect(loadEnv({ ...required, UPLOADS_DIR: '/data/uploads' }).UPLOADS_DIR).toBe(
      '/data/uploads',
    );
    const env = loadEnv({
      ...required,
      API_PUBLIC_URL: '',
      REVALIDATE_SECRET: '',
      UPLOADS_DIR: '',
    });
    expect(env.API_PUBLIC_URL).toBe('http://localhost:4000');
    expect(env.REVALIDATE_SECRET).toBeUndefined();
    expect(env.UPLOADS_DIR).toBeUndefined();
  });

  it('has no external storage settings any more', () => {
    const env = loadEnv({ ...required, STORAGE_DRIVER: 'cloudinary', CLOUDINARY_API_KEY: 'x' });
    expect(env).not.toHaveProperty('STORAGE_DRIVER');
    expect(env).not.toHaveProperty('CLOUDINARY_API_KEY');
  });

  it('refuses a short revalidation secret and an upload limit out of range', () => {
    expect(() => loadEnv({ ...required, REVALIDATE_SECRET: 'short' })).toThrow();
    expect(() => loadEnv({ ...required, UPLOAD_MAX_MB: '50' })).toThrow();
  });
});

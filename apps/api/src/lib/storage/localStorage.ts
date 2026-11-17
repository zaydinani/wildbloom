import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StorageProvider } from './types';

/**
 * Images on this server's disk, served by the API at /uploads/<name>. Fine for
 * one server; hosts with ephemeral disks (Render, Railway…) need Cloudinary or
 * a persistent volume.
 */
export function createLocalStorage(directory: string, publicBaseUrl: string): StorageProvider {
  return {
    name: 'local',
    async save({ bytes, type }) {
      await mkdir(directory, { recursive: true });
      // A random name: nothing from the uploader's file name ends up on disk.
      const name = `${randomUUID()}.${type.extension}`;
      await writeFile(path.join(directory, name), bytes, { flag: 'wx' });
      return { url: `${publicBaseUrl}/uploads/${name}` };
    },
  };
}

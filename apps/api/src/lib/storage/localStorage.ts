import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StorageProvider } from './types';

/** The only names this storage ever writes: a UUID and an image extension. */
const STORED_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/**
 * Images on this server's disk, served by the API at /uploads/<name>. On hosts
 * whose disk is wiped on each deploy, point UPLOADS_DIR at a persistent volume.
 */
export function createLocalStorage(directory: string, publicBaseUrl: string): StorageProvider {
  const prefix = `${publicBaseUrl}/uploads/`;

  /** The file name behind a URL of this storage, or null. Never a path: no traversal. */
  const storedName = (url: string): string | null => {
    if (!url.startsWith(prefix)) return null;
    const name = url.slice(prefix.length);
    return STORED_NAME.test(name) ? name : null;
  };

  return {
    name: 'local',
    async save({ bytes, type }) {
      await mkdir(directory, { recursive: true });
      // A random name: nothing from the uploader's file name ends up on disk.
      const name = `${randomUUID()}.${type.extension}`;
      await writeFile(path.join(directory, name), bytes, { flag: 'wx' });
      return { url: `${prefix}${name}` };
    },
    owns: (url) => storedName(url) !== null,
    async remove(url) {
      const name = storedName(url);
      if (!name) return;
      try {
        await unlink(path.join(directory, name));
      } catch (error) {
        // Already gone: nothing to do.
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    },
  };
}

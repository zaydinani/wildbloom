import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../../config/env';
import { createLocalStorage } from './localStorage';
import type { StorageProvider } from './types';

export type { StorageProvider } from './types';

/** Uploads folder (served at /uploads): UPLOADS_DIR, or apps/api/uploads. */
export const uploadDirectory = env.UPLOADS_DIR
  ? path.resolve(env.UPLOADS_DIR)
  : fileURLToPath(new URL('../../../uploads', import.meta.url));

/** Where uploaded images are kept. */
export const storage: StorageProvider = createLocalStorage(uploadDirectory, env.API_PUBLIC_URL);

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../../config/env';
import { createCloudinaryStorage } from './cloudinaryStorage';
import { createLocalStorage } from './localStorage';
import type { StorageProvider } from './types';

export type { StorageProvider } from './types';

/** Local uploads folder (served at /uploads): UPLOAD_DIR, or apps/api/uploads. */
export const uploadDirectory = env.UPLOAD_DIR
  ? path.resolve(env.UPLOAD_DIR)
  : fileURLToPath(new URL('../../../uploads', import.meta.url));

/** The storage chosen with STORAGE_DRIVER. */
export const storage: StorageProvider =
  env.STORAGE_DRIVER === 'cloudinary'
    ? createCloudinaryStorage({
        // The env check guarantees all three when the driver is cloudinary.
        cloudName: env.CLOUDINARY_CLOUD_NAME!,
        apiKey: env.CLOUDINARY_API_KEY!,
        apiSecret: env.CLOUDINARY_API_SECRET!,
        folder: env.CLOUDINARY_FOLDER,
      })
    : createLocalStorage(uploadDirectory, env.API_PUBLIC_URL);

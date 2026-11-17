import type { ImageType } from '../imageType';

/** An image to store: its bytes and its checked type. */
export type StoredFileInput = { bytes: Buffer; type: ImageType };

/**
 * Where uploaded images go. `local` (default) writes to this server's disk and
 * serves them under /uploads; `cloudinary` sends them to Cloudinary. Add another
 * (S3, R2…) by implementing this and choosing it in lib/storage/index.ts.
 */
export interface StorageProvider {
  readonly name: string;
  /** Saves the image under a new random name and returns its public URL. */
  save(file: StoredFileInput): Promise<{ url: string }>;
}

import type { ImageType } from '../imageType';

/** An image to store: its bytes and its checked type. */
export type StoredFileInput = { bytes: Buffer; type: ImageType };

/**
 * Where uploaded images go. The only implementation is `local`: this server's
 * disk (UPLOADS_DIR), served under /uploads. Another one can be added by
 * implementing this and choosing it in lib/storage/index.ts.
 */
export interface StorageProvider {
  readonly name: string;
  /** Saves the image under a new random name and returns its public URL. */
  save(file: StoredFileInput): Promise<{ url: string }>;
  /** True when `url` points to a file this storage holds. */
  owns(url: string): boolean;
  /** Deletes the file behind `url`. Unknown URLs and missing files are ignored. */
  remove(url: string): Promise<void>;
}

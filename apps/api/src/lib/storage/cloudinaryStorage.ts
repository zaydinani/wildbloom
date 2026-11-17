import { createHash } from 'node:crypto';
import type { StorageProvider } from './types';

export type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
};

/**
 * Images on Cloudinary, through its upload API (a signed request, no SDK).
 * Cloudinary picks the file name; the URL it returns is stored as is.
 */
export function createCloudinaryStorage(config: CloudinaryConfig): StorageProvider {
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`;

  return {
    name: 'cloudinary',
    async save({ bytes, type }) {
      const timestamp = String(Math.floor(Date.now() / 1000));
      // Signature: the signed parameters in alphabetical order, then the secret, SHA-1.
      const signature = createHash('sha1')
        .update(`folder=${config.folder}&timestamp=${timestamp}${config.apiSecret}`)
        .digest('hex');

      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(bytes)], { type: type.mime }));
      form.append('api_key', config.apiKey);
      form.append('timestamp', timestamp);
      form.append('folder', config.folder);
      form.append('signature', signature);

      const response = await fetch(endpoint, { method: 'POST', body: form });
      if (!response.ok) {
        throw new Error(`Cloudinary upload failed: ${response.status} ${await response.text()}`);
      }
      const { secure_url: url } = (await response.json()) as { secure_url: string };
      return { url };
    },
  };
}

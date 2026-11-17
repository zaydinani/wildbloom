import type { UploadedImage } from '@wildbloom/shared';
import type { RequestHandler } from 'express';
import { HttpError } from '../lib/httpError';
import { detectImageType } from '../lib/imageType';
import { storage } from '../lib/storage';

/** POST /api/admin/uploads: one JPEG, PNG or WebP image → its public URL. */
export const uploadImage: RequestHandler = async (request, response) => {
  if (!request.file) {
    throw new HttpError(400, 'FILE_REQUIRED', 'Send an image in a "file" field.');
  }
  const type = detectImageType(request.file.buffer);
  if (!type) {
    throw new HttpError(
      415,
      'UNSUPPORTED_FILE_TYPE',
      'Only JPEG, PNG and WebP images are accepted.',
    );
  }
  const { url } = await storage.save({ bytes: request.file.buffer, type });
  const body: UploadedImage = { url };
  response.status(201).json(body);
};

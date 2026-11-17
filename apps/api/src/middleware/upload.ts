import type { RequestHandler } from 'express';
import multer from 'multer';
import { env } from '../config/env';
import { HttpError } from '../lib/httpError';

const maxBytes = env.UPLOAD_MAX_MB * 1024 * 1024;

// Kept in memory (a few MB at most): the bytes are checked before anything is stored.
const parseSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxBytes, files: 1, fields: 0 },
}).single('file');

/**
 * Reads one file from a multipart "file" field, with size and count limits.
 * Multer's errors become the API's usual error shape.
 */
export const receiveImage: RequestHandler = (request, response, next) => {
  parseSingleImage(request, response, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        next(
          new HttpError(413, 'FILE_TOO_LARGE', `Images are limited to ${env.UPLOAD_MAX_MB} MB.`, {
            maxMb: env.UPLOAD_MAX_MB,
          }),
        );
        return;
      }
      next(
        new HttpError(400, 'INVALID_UPLOAD', 'Send one image in a "file" field.', {
          reason: error.code,
        }),
      );
      return;
    }
    next(error);
  });
};

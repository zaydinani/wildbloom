import { logger } from '../lib/logger';
import { prisma } from '../lib/prisma';
import { storage } from '../lib/storage';

/*
 * Uploaded images are deleted from disk once nothing uses them any more: a
 * product, category, occasion or add-on, or an order's snapshot (orders keep
 * showing the photo of what was bought, even after the product changes).
 */

async function isReferenced(url: string): Promise<boolean> {
  const counts = await Promise.all([
    prisma.productImage.count({ where: { url } }),
    prisma.category.count({ where: { imageUrl: url } }),
    prisma.occasion.count({ where: { imageUrl: url } }),
    prisma.addOn.count({ where: { imageUrl: url } }),
    prisma.orderItem.count({ where: { imageUrl: url } }),
  ]);
  return counts.some((count) => count > 0);
}

/**
 * Deletes the files of `urls` that this server stored and nothing references.
 * Runs after the change is saved; a failure is logged and never undoes the change.
 */
export async function releaseImages(urls: Iterable<string>): Promise<void> {
  for (const url of new Set(urls)) {
    if (!storage.owns(url)) continue;
    try {
      if (await isReferenced(url)) continue;
      await storage.remove(url);
    } catch (error) {
      logger.warn({ err: error, url }, 'Could not delete an unused uploaded image');
    }
  }
}

/** The URLs in `before` that are no longer in `after`. */
export function droppedUrls(before: Iterable<string>, after: Iterable<string>): string[] {
  const kept = new Set(after);
  return [...new Set(before)].filter((url) => !kept.has(url));
}

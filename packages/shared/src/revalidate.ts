import { z } from 'zod';

/*
 * POST /api/revalidate on the storefront: refreshes cached shop data right after
 * it changes (called by the API or the dashboard). Sent with
 * `Authorization: Bearer <REVALIDATE_SECRET>`.
 */

/** What the storefront caches, by tag. */
export const revalidateTags = [
  /** Products and add-ons. */
  'products',
  /** Categories, occasions, flower types and colours. */
  'categories',
  /** Shop settings (delivery, contact, hours…). */
  'settings',
] as const;
export type RevalidateTag = (typeof revalidateTags)[number];

export const revalidateRequestSchema = z.object({
  tags: z.array(z.enum(revalidateTags)).min(1),
});

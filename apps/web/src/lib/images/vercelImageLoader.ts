import type { ImageLoaderProps } from 'next/image';

/*
 * Image loader used on Vercel (next.config.ts). There the project runs as
 * "services" (vercel.json), and Next's own optimizer (/_next/image) is not
 * routed to the storefront, so images would 404. Unsplash resizes and picks
 * the format itself through its URL parameters, so ask it for the size the
 * page needs. Anything else (photos uploaded in the dashboard) is served as is.
 */
export default function vercelImageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (!src.startsWith('https://images.unsplash.com/')) return src;
  const url = new URL(src);
  url.searchParams.set('w', String(width));
  url.searchParams.set('q', String(quality ?? 75));
  url.searchParams.set('auto', 'format');
  return url.toString();
}

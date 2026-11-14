/**
 * Demo photos from Unsplash. Replace with your own: any https URL works as long
 * as its host is listed in next.config.ts → images.remotePatterns.
 */
export function unsplash(photoId: string): string {
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1200&q=80`;
}

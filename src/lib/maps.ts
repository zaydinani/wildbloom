import { siteConfig } from '@/config/site.config';
import type { Locale } from '@/i18n/locales';

/** Google Maps embed for the shop (no API key needed). Uses `location.mapEmbedUrl` when set. */
export function mapEmbedUrl(locale: Locale): string {
  const { mapEmbedUrl: custom, geo } = siteConfig.location;
  if (custom) return custom;
  return `https://maps.google.com/maps?q=${geo.latitude},${geo.longitude}&z=16&hl=${locale}&output=embed`;
}

/** Link that opens directions in Google Maps. */
export function directionsUrl(): string {
  const { geo } = siteConfig.location;
  return `https://www.google.com/maps/dir/?api=1&destination=${geo.latitude},${geo.longitude}`;
}

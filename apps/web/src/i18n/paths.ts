import type { Locale } from './locales';
import { getPathname } from './navigation';

type Href = Parameters<typeof getPathname>[0]['href'];

/** Public URL path of a route in a locale: ('/shop', 'fr') → '/boutique', ('/shop', 'en') → '/en/shop'. */
export function localizedPath(href: Href, locale: Locale): string {
  return getPathname({ href, locale });
}

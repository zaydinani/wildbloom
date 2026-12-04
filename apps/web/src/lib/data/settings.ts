import { unstable_rethrow } from 'next/navigation';
import { cache } from 'react';
import type { PublicSettings } from '@wildbloom/shared';
import { dataSource } from '@/config/dataSource';
import { siteConfig } from '@/config/site.config';
import type { SiteConfig } from '@/config/types';
import { fetchSettings } from './api';

/**
 * The shop's settings with what the API owns merged in: delivery rules and fee,
 * city, address, contact, opening hours, time zone, local phone rule, currency.
 * The rest (brand name, logo, URL, map position, social links) stays in
 * site.config, as it is part of the site's build rather than the shop's data.
 */
export function withApiSettings(base: SiteConfig, settings: PublicSettings): SiteConfig {
  return {
    ...base,
    contact: settings.contact,
    location: {
      ...base.location,
      city: settings.address.city,
      streetAddress: settings.address.streetAddress,
      postalCode: settings.address.postalCode,
      localPhonePattern: settings.localPhonePattern,
    },
    timeZone: settings.timeZone,
    hours: settings.hours,
    currency: { code: settings.currency },
    delivery: settings.delivery,
  };
}

/**
 * Server-side settings for this render. In API mode, an unreachable API falls
 * back to site.config so pages still render; checkout then reports the outage.
 */
export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  if (dataSource === 'mock') return siteConfig;
  try {
    return withApiSettings(siteConfig, await fetchSettings());
  } catch (error) {
    // Let Next's "render this page later" signal through (see api.ts).
    unstable_rethrow(error);
    console.error('Settings unavailable, using site.config:', error);
    return siteConfig;
  }
});

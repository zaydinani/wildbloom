'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { DataSource } from '@/config/dataSource';
import { siteConfig } from '@/config/site.config';
import type { SiteConfig } from '@/config/types';

type SiteConfigContextValue = {
  config: SiteConfig;
  dataSource: DataSource;
  /** The API's public base URL (API mode only). */
  apiUrl: string;
  /** The API answers on the page's own domain (apiUrl is then empty). */
  apiSameOrigin?: boolean;
};

// Outside the provider (e.g. the root error page) the static config applies.
const SiteConfigContext = createContext<SiteConfigContextValue>({
  config: siteConfig,
  dataSource: 'mock',
  apiUrl: '',
});

type SiteConfigProviderProps = SiteConfigContextValue & { children: ReactNode };

/**
 * Hands the server's settings to client components, so the browser uses the
 * same delivery fee, cutoff and contact details the page was rendered with.
 */
export function SiteConfigProvider({ children, ...value }: SiteConfigProviderProps) {
  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
}

/** The shop's settings, in client components. Server code uses getSiteConfig(). */
export function useSiteConfig(): SiteConfig {
  return useContext(SiteConfigContext).config;
}

/** Where data comes from, and the API address for browser calls (checkout). */
export function useDataSource(): Required<
  Pick<SiteConfigContextValue, 'dataSource' | 'apiUrl' | 'apiSameOrigin'>
> {
  const { dataSource, apiUrl, apiSameOrigin = false } = useContext(SiteConfigContext);
  return { dataSource, apiUrl, apiSameOrigin };
}

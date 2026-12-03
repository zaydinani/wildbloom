import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/*
 * Product images uploaded in the dashboard are served by the API (/uploads/…).
 * NEXT_PUBLIC_API_URL and NEXT_PUBLIC_SITE_URL are read at build time.
 */
const apiUrl = process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL) : null;
// On Vercel the API shares the shop's domain (vercel.json), so uploads live under the site's own URL.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : null;
const uploadHosts = [apiUrl, siteUrl].filter(
  (url, index, all): url is URL =>
    url !== null && all.findIndex((other) => other?.host === url.host) === index,
);
// Next refuses to optimize images from local addresses (SSRF protection). Allow it
// only when the API itself is local (development, e2e), never for a public API.
const apiIsLocal = apiUrl !== null && ['localhost', '127.0.0.1', '[::1]'].includes(apiUrl.hostname);

// Sent with every page. They change nothing visible: no framing by other sites,
// no MIME sniffing, a short referrer, no camera/microphone/location access.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  // HTTPS only once the site is served over HTTPS (browsers ignore it over plain HTTP).
  ...(process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://')
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
    : []),
];

const nextConfig: NextConfig = {
  // Don't advertise the framework (X-Powered-By: Next.js).
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // The shared package ships TypeScript source, so Next compiles it with the app.
  transpilePackages: ['@wildbloom/shared'],
  // Lets every module write `@use 'abstracts' as *;` wherever it lives.
  sassOptions: { loadPaths: [path.join(process.cwd(), 'src/styles')] },
  images: {
    // AVIF first (smaller files at the same look), WebP for browsers without it.
    formats: ['image/avif', 'image/webp'],
    // Uploaded images never change (random names) and the demo photos are fixed:
    // keep optimized copies for 31 days instead of 4 hours.
    minimumCacheTTL: 2_678_400,
    // Demo images come from Unsplash. Add your own CDN host here when you swap them out.
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      ...uploadHosts.map((url) => ({
        protocol: url.protocol.replace(':', '') as 'http' | 'https',
        hostname: url.hostname,
        port: url.port,
        pathname: '/uploads/**',
      })),
    ],
    dangerouslyAllowLocalIP: apiIsLocal,
    // On Vercel (services mode) /_next/image is not routed to this app: images are
    // sized by their host instead (see src/lib/images/vercelImageLoader.ts).
    ...(process.env.VERCEL
      ? { loader: 'custom' as const, loaderFile: './src/lib/images/vercelImageLoader.ts' }
      : {}),
  },
};

export default withNextIntl(nextConfig);

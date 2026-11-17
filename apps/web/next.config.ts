import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/*
 * Product images uploaded in the dashboard are served by the API (/uploads/…,
 * local storage) or by Cloudinary. NEXT_PUBLIC_API_URL is read at build time.
 */
const apiUrl = process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL) : null;
// Next refuses to optimize images from local addresses (SSRF protection). Allow it
// only when the API itself is local (development, e2e), never for a public API.
const apiIsLocal = apiUrl !== null && ['localhost', '127.0.0.1', '[::1]'].includes(apiUrl.hostname);

const nextConfig: NextConfig = {
  // The shared package ships TypeScript source, so Next compiles it with the app.
  transpilePackages: ['@wildbloom/shared'],
  // Lets every module write `@use 'abstracts' as *;` wherever it lives.
  sassOptions: { loadPaths: [path.join(process.cwd(), 'src/styles')] },
  images: {
    // Demo images come from Unsplash. Add your own CDN host here when you swap them out.
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      ...(apiUrl
        ? [
            {
              protocol: apiUrl.protocol.replace(':', '') as 'http' | 'https',
              hostname: apiUrl.hostname,
              port: apiUrl.port,
              pathname: '/uploads/**',
            },
          ]
        : []),
    ],
    dangerouslyAllowLocalIP: apiIsLocal,
  },
};

export default withNextIntl(nextConfig);

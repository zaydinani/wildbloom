import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Lets every module write `@use 'abstracts' as *;` wherever it lives.
  sassOptions: { loadPaths: [path.join(process.cwd(), 'src/styles')] },
  images: {
    // Demo images come from Unsplash. Add your own CDN host here when you swap them out.
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },
};

export default withNextIntl(nextConfig);

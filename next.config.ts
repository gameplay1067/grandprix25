import type { NextConfig } from 'next';

/**
 * Vercel's Next.js adapter expects the normal `.next` build output and its
 * routes-manifest.json. Keep static export for local desktop/standalone builds,
 * where Electron loads the generated `out/` directory through the `ur://` protocol.
 * Vercel provides VERCEL=1 during the deployment build.
 */
const isVercelBuild = process.env.VERCEL === '1';

const nextConfig: NextConfig = {
  ...(isVercelBuild
    ? {}
    : {
        output: 'export' as const,
        assetPrefix: '.',
      }),
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;

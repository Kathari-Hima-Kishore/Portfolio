/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable the 'N' (Next.js build compilation indicator) in the bottom right corner
  devIndicators: false,

  // Allow dev access from local network IPs (HMR/websocket).
  allowedDevOrigins: ['192.168.29.11'],

  // Spline ships ESM that needs transpilation in Next.
  transpilePackages: ['@splinetool/react-spline'],

  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },

  // Prevent browser from sniffing .spline files as fonts
  // by setting the correct Content-Type and X-Content-Type-Options headers.
  async headers() {
    return [
      {
        source: '/(.*).spline',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/octet-stream',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            // The scene is ~4.8 MB. Without this, Vercel serves public files
            // with max-age=0 and every visit re-downloads it; the runtime then
            // streams and parses it while rendering, which is what makes the
            // first seconds on the deployed site stutter.
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ];
  },

  // Next 16 defaults to Turbopack; an empty config acknowledges that we have
  // no Turbopack-specific overrides (the old webpack file-loader rule for
  // .spline imports was unused — the scene is loaded by URL).
  turbopack: {},
};

module.exports = nextConfig;
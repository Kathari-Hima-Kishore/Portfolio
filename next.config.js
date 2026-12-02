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
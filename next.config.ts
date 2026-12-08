import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Leave and activity evidence can be up to 10 MB. The default server-action
    // body limit is 1 MB, which would reject a normal phone photograph.
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
  // University wordmarks and campus photos never change between deploys, so
  // the browser and CDN can keep them instead of revalidating on every visit.
  async headers() {
    return [
      {
        source: "/universities/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/campus/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

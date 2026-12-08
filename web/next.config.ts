import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();
const apiOrigin = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["recharts"],
  images: {
    domains: ["www.themealdb.com"],
  },
  async rewrites() {
    if (!apiOrigin) return [];
    return [
      {
        source: "/api/:path((?!auth(?:/|$)|currency-rates(?:/|$)).*)",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);

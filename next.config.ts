import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Allow images from any external website URL or inline data URL without domain rejections
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "**",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;

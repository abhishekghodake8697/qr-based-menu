import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      {
        pathname: "/api/media/**",
      },
      {
        pathname: "/food/**",
      },
      {
        pathname: "/restaurant/**",
      },
    ],
  },
};

export default nextConfig;

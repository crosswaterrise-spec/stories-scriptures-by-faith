import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is only for self-hosting (container / VM deploys).
  // Vercel builds with its own output, so plain `next build` stays standard here.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

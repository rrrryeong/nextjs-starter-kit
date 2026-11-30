import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Keep resolution and file watching inside this standalone project.
    root: __dirname,
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Erzeugt .next/standalone für das schlanke Docker-Image (Coolify).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Pas d'optimisation d'images distantes : le README utilise de simples <img>.
    unoptimized: true,
  },
};

export default nextConfig;

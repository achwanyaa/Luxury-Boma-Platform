import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Only our own public media bucket, so nobody can spend the resizing allowance on other pictures.
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/property-media/**", supabaseUrl)]
      : [],
    // Few widths, kept for a month: each new width of a photo counts towards the plan's monthly allowance.
    // An uploaded file never changes under the same name, so a long life is safe.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [192, 384],
    minimumCacheTTL: 2678400,
  },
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

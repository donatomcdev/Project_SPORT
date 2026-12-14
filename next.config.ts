import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The booking ticket image reads its logo and fonts from disk: ship them
  // with that route's serverless function on Vercel.
  outputFileTracingIncludes: {
    "/mis-reservas/[id]/comprobante": ["./src/assets/brand/logo-ticket.png", "./src/assets/fonts/*.woff"],
  },
  images: {
    // Court photos live in Supabase Storage (bucket 'public-assets').
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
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

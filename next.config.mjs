/** @type {import('next').NextConfig} */

const nextConfig = {
  env: { NEXT_PUBLIC_HOSTED_MEDIA: process.env.VERCEL === "1" ? "1" : "0" },
  // Three 3 MiB photos take 12 MiB after base64 encoding, plus the report JSON.
  experimental: { proxyClientMaxBodySize: "16mb" },

  async rewrites() {
    // Vercel Services routes /api directly to FastAPI on the same domain.
    if (process.env.VERCEL === "1") return [];
    const backend = process.env.FASTAPI_URL || "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${backend}/:path*` }];
  },

  cacheComponents: true,
  partialPrefetching: true,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import { STATIC_HEADERS } from "./lib/security";

const nextConfig: NextConfig = {
  // No Cache Components / partial prerendering: every page must render per request so
  // Next.js can stamp the CSP nonce from proxy.ts onto its scripts.
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: STATIC_HEADERS },
      // API responses are never cached and never framed.
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;

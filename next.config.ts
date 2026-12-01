import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

// Gives `next dev` access to the D1 and R2 bindings declared in the generated
// Wrangler config. The call is a no-op outside the dev server.
initOpenNextCloudflareForDev({ configPath: "./freebuff.wrangler.jsonc" });

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
  allowedDevOrigins: [
    "en4i4iesg9-3000.agent37.app",
    "pv-b63ce7a69e94-a37l-98c5cf01-ecef-4853-98b2-fa4d149041de.freebuff.site",
    "pv-b63ce7a69e94-bf1ca83c-e4ba-4c8e-a498-4f39d8e171e2.style.dev",
    "pv-b63ce7a69e94-8e7c6bd9-3771-4191-85b7-ad8af1a91037.style.dev",
    "pv-b63ce7a69e94-d3e0ec27-9c27-43d1-86b5-9be52e98aa5f.style.dev",
    "pv-b63ce7a69e94-7d81ded8-dfaf-41df-a9fc-26d8a376523a.style.dev",
    "pv-b63ce7a69e94-23b56cfd-8e86-4f2e-abc9-55f45d1a156c.style.dev",
  ],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  experimental: {
    // Seller product photos travel through a server action before landing in R2.
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ["@react-pdf/renderer", "pg"],
  poweredByHeader: false,
  agentRules: false,
  experimental: { serverActions: { bodySizeLimit: "60mb" } },
  async headers() {
    const base = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
    ];
    return [
      { source: "/((?!w/).*)", headers: [...base, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // Public widgets are embeddable on any site (frame-ancestors set by the route itself)
      { source: "/w/:path*", headers: base },
    ];
  },
};

export default nextConfig;

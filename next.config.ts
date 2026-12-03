import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  // Directives that need no nonces. There is deliberately no script-src, so inline
  // Next.js scripts and the optional Turnstile widget keep working.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Serve the site from the apex domain only.
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.revdian.com" }],
        destination: "https://revdian.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

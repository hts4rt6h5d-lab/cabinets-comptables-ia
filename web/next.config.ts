import type { NextConfig } from "next";

// Applied to every response. The PDF reader embeds a Supabase Storage signed
// URL in an <iframe>, so frame-ancestors/CSP stay same-origin rather than
// locking frame-src down to a fixed Supabase host that varies per
// environment — the signed URL's own short TTL is what limits its exposure.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/(.*)", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;

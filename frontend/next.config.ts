import type { NextConfig } from "next";

// Where the browser may connect and load from. The API also serves service
// photos, and socket.io (live chat) uses the same origin over WebSocket.
const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").origin;
const wsOrigin = apiOrigin.replace(/^http/, "ws");
const isDev = process.env.NODE_ENV !== "production";
// Vercel's preview toolbar (preview deployments only).
const vercelLive = "https://vercel.live";

const csp = [
  "default-src 'self'",
  // Next.js inlines small scripts for hydration; dev mode also needs eval.
  `script-src 'self' 'unsafe-inline' ${vercelLive}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${apiOrigin} https:`,
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} ${wsOrigin} ${vercelLive}${isDev ? " ws:" : ""}`,
  `frame-src ${vercelLive}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Only when the API is on https too (true in production), so local runs keep working.
  ...(!isDev && apiOrigin.startsWith("https:") ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Location is used to share a provider's position during a job; nothing else.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

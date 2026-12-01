// Data fetching for server components (page titles, sitemap). Kept separate from
// lib/api.ts, which depends on browser-only code.
export const SERVER_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://home-hero-web.vercel.app").replace(/\/$/, "");

/** GET from the API on the server, cached for a few minutes. Returns null on any error. */
export async function serverGet<T>(path: string, revalidate = 300): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API_BASE}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Plain text for a meta description: one line, at most ~155 characters. */
export const metaText = (s: string | undefined | null, max = 155) => {
  const one = String(s || "").replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
};

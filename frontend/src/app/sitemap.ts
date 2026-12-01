import type { MetadataRoute } from "next";
import { SITE_URL, serverGet } from "@/lib/server-api";

interface Entries { listings: { id: string; updatedAt: string }[]; providers: { id: string; updatedAt: string }[] }

// Rebuilt at most once an hour.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await serverGet<Entries>("/api/listings/sitemap", 3600);
  const pages: MetadataRoute.Sitemap = ["", "/search", "/services", "/pricing"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "daily",
    priority: p === "" ? 1 : 0.8,
  }));
  return [
    ...pages,
    ...(data?.listings || []).map((l) => ({ url: `${SITE_URL}/services/${l.id}`, lastModified: l.updatedAt, priority: 0.7 })),
    ...(data?.providers || []).map((p) => ({ url: `${SITE_URL}/providers/${p.id}`, lastModified: p.updatedAt, priority: 0.6 })),
  ];
}

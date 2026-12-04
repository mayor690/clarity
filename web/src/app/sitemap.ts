import type { MetadataRoute } from "next";
import { getMarkets } from "@/lib/activity";
import { siteUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Static pages plus one entry per market, read from the realm. Falls back to static pages if the node is down. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = ["", "/create", "/leaderboard", "/portfolio", "/how-it-works"].map((p) => ({
    url: `${base}${p}`, changeFrequency: p === "" ? "hourly" : "weekly", priority: p === "" ? 1 : 0.6,
  }));
  try {
    const markets = await getMarkets();
    return [...pages, ...markets.map((m) => ({ url: `${base}/markets/${m.id}`, lastModified: new Date((m.resolvedAt || m.createdAt) * 1000), changeFrequency: "hourly" as const, priority: 0.8 }))];
  } catch {
    return pages;
  }
}

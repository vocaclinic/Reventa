import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

const routes: { path: string; priority: number; changeFrequency: "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "monthly" },
  { path: "/services", priority: 0.9, changeFrequency: "monthly" },
  { path: "/home-health-rcm", priority: 0.9, changeFrequency: "monthly" },
  { path: "/hospice-rcm", priority: 0.9, changeFrequency: "monthly" },
  { path: "/specialties", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.7, changeFrequency: "yearly" },
  { path: "/contact", priority: 0.8, changeFrequency: "yearly" },
  // The legal pages are left out while they are noindex templates awaiting counsel review.
];

/** Date the site content last changed meaningfully. Update it with content releases. */
const CONTENT_UPDATED = new Date("2026-11-29");

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: absoluteUrl(route.path),
    lastModified: CONTENT_UPDATED,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}

import type { MetadataRoute } from "next";
import { guestClient } from "@/features/listings/data";
import { slugPattern } from "@/features/listings/validation";
import { indexOrigin } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = indexOrigin();
  if (!origin) return [];
  const entries: MetadataRoute.Sitemap = ["/", "/phong-tro"].map(path => ({url: origin + path}));
  const client = guestClient();
  if (!client) return entries;
  // The public view removes unapproved, hidden, and expired rows before projection.
  const size = 500;
  for (let start = 0; start < 5000; start += size) {
    const { data, error } = await client.from("public_listings")
      .select("slug,confirmed_at").eq("is_demo", false)
      .order("slug").range(start, start + size - 1);
    if (error || !data) return entries.slice(0, 2);
    for (const row of data) {
      if (row.slug.length <= 140 && slugPattern.test(row.slug)) {
        entries.push({ url: origin + "/phong-tro/" + row.slug, lastModified: row.confirmed_at });
      }
    }
    if (data.length < size) break;
  }
  return entries;
}

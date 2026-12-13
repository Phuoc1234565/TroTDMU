import type { MetadataRoute } from "next";
import { indexOrigin } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  const origin = indexOrigin();
  return origin
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: origin + "/sitemap.xml" }
    : { rules: { userAgent: "*", disallow: "/" } };
}

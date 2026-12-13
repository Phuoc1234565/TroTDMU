import type { Metadata } from "next";

export const siteName = "TrọTDMU";
export const siteDescription = "Tìm phòng gần TDMU, xem tiền thuê, tiền cọc và ước tính điện nước trước khi đi xem.";
const noindex = { index: false, follow: false };

export function siteOrigin(raw = process.env.SITE_URL) {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (
      url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash ||
      !url.hostname.includes(".") || url.hostname === "127.0.0.1" ||
      url.hostname.endsWith(".localhost") || url.hostname.endsWith(".local")
    ) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function indexOrigin(
  flag = process.env.TRO_ENABLE_INDEXING,
  vercel = process.env.VERCEL_ENV,
  origin = siteOrigin(),
) {
  return flag === "true" && (!vercel || vercel === "production") ? origin : undefined;
}

export function publicMetadata(options: {
  path: string; title: string; description: string; indexable?: boolean;
}): Metadata {
  const { path, title, description, indexable = true } = options;
  const origin = siteOrigin();
  const index = indexable && Boolean(indexOrigin());
  return {
    title,
    description,
    robots: index ? { index: true, follow: true } : noindex,
    ...(origin ? {
      alternates: { canonical: new URL(path, origin).href },
      openGraph: {
        type: "website", locale: "vi_VN", siteName, title, description,
        url: new URL(path, origin).href,
        images: [{ url: new URL("/share-card.png", origin).href, width: 1200, height: 630, alt: "TrọTDMU · Tìm phòng gần trường" }],
      },
      twitter: { card: "summary_large_image", title, description, images: [new URL("/share-card.png", origin).href] },
    } : {}),
  };
}

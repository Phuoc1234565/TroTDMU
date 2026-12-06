import { currentRole, photoBucket, photoPath, visibleListing } from "@/features/listings/data";
import { photoId, slugPattern } from "@/features/listings/validation";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" };
const missing = () => new Response(null, { status: 404, headers });

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; photo: string }> }) {
  const { slug, photo } = await params;
  if (slug.length > 140 || !slugPattern.test(slug) || !photoId.safeParse(photo).success) return missing();
  const publicRow = await visibleListing(slug);
  let row = publicRow?.photo_ids.includes(photo) ? publicRow : null;
  const bucket = photoBucket();
  if (!bucket) return missing();
  if (!row) {
    const account = await currentRole();
    if (!account || account.role === "student") return missing();
    const privateRow = await account.client.from("listings").select("id,owner_id,photo_ids").eq("slug", slug).maybeSingle();
    const item = privateRow.data;
    if (privateRow.error || !item?.photo_ids.includes(photo) ||
        (account.role !== "admin" && item.owner_id !== account.user.id)) return missing();
    const image = await bucket.download(photoPath(item.id, photo));
    return image.error || !image.data ? missing() : new Response(image.data, { headers: { ...headers, "Content-Type": "image/webp" } });
  }
  const image = await bucket.download(photoPath(row.id, photo));
  if (image.error || !image.data) return missing();
  row = await visibleListing(slug);
  if (!row?.photo_ids.includes(photo)) return missing();
  return new Response(image.data, { headers: { ...headers, "Content-Type": "image/webp" } });
}

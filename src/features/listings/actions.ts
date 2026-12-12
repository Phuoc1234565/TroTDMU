"use server";
import { randomUUID } from "node:crypto";
import { normalizePhoto } from "./normalize-photo";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentRole, photoBucket, photoPath } from "./data";
import { isAmenity } from "@/features/search/filters";
import { availability, fields, photoBytes, photoId, photoLimit, transition } from "./validation";

export type Result = { error?: string; done?: string };
const msg = (error: string): Result => ({ error });
const lifetime = 30 * 86400000;
const fresh = () => ({ confirmed_at: new Date().toISOString(), expires_at: new Date(Date.now() + lifetime).toISOString() });

export async function saveListing(id: string | null, _state: Result, form: FormData): Promise<Result> {
  const account = await currentRole();
  if (account?.role !== "landlord") return msg("Chỉ chủ trọ mới được đăng hoặc sửa tin.");
  const val = fields.safeParse({
    ...Object.fromEntries([...form].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v).trim()])),
    is_demo: form.get("is_demo") === "on",
  });
  if (!val.success) return msg("Kiểm tra lại cơ sở, nội dung và các ô giá. Điền số nguyên VND, hoặc để trống nếu chưa biết.");
  const lat = String(form.get("approx_lat") ?? "").trim();
  const lng = String(form.get("approx_lng") ?? "").trim();
  if (!lat || !lng || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng)) ||
      Math.abs(Number(lat)) > 90 || Math.abs(Number(lng)) > 180)
    return msg("Nhập tọa độ gần đúng của khu vực, không dùng tọa độ cửa phòng.");
  const { client, user } = account;
  let old: { slug: string; photo_ids: string[] } | null = null;
  if (id) {
    if (!photoId.safeParse(id).success) return msg("Không tìm thấy tin.");
    const result = await client.from("listings").select("slug,photo_ids").eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (result.error || !result.data) return msg("Không tìm thấy tin của bạn.");
    old = result.data;
  }
  const files = form.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
  const keep = (old?.photo_ids ?? []).filter((photo) => !form.getAll("removePhoto").includes(photo));
  if (files.length + keep.length > photoLimit || files.some((file) => file.size > photoBytes) || files.reduce((size, file) => size + file.size, 0) > 3_500_000)
    return msg("Tối đa 3 ảnh mỗi tin, mỗi ảnh tối đa 2 MB và mỗi lượt gửi tối đa 3,5 MB.");
  const bucket = files.length ? photoBucket() : null;
  if (files.length && !bucket) return msg("Chưa bật lưu trữ ảnh trên môi trường này.");
  // Use the immutable listing ID, never a user-controlled storage path.
  const listingId = id ?? randomUUID();
  const slug = old?.slug ?? `phong-${listingId}`;
  const prepared: { imageId: string; bytes: Buffer }[] = [];
  for (const file of files) {
    try {
      const bytes = await normalizePhoto(Buffer.from(await file.arrayBuffer()));
      prepared.push({ imageId: randomUUID(), bytes });
    } catch {
      return msg("Không đọc được ảnh. Hãy thử ảnh JPEG, PNG hoặc WebP khác.");
    }
  }
  // Supabase's GĐ1 column grant does not allow choosing arbitrary database IDs.
  // New rows are created first as pending. An upload failure never publishes a partial row.
  let persistedId = listingId;
  const amenities = [...new Set(form.getAll("amenities").filter(isAmenity))];
  const payload = {
    ...val.data, amenities, approx_lat: Math.round(Number(lat) * 100) / 100, approx_lng: Math.round(Number(lng) * 100) / 100,
    ...fresh(),
  };
  if (!id) {
    const created = await client.from("listings").insert({ ...payload, slug }).select("id").single();
    if (created.error || !created.data) return msg("Không tạo được tin. Kiểm tra cơ sở hoặc thử lại.");
    persistedId = created.data.id;
  }
  const uploaded: string[] = [];
  const recover = async () => {
    if (uploaded.length) await bucket?.remove(uploaded.map((img) => photoPath(persistedId, img)));
    if (!id) redirect(`/chu-tro/${persistedId}?notice=anh-loi`);
    return msg("Không lưu được tin hoặc ảnh. Nội dung cũ vẫn được giữ.");
  };
  for (const asset of prepared) {
    const upload = await bucket!.upload(photoPath(persistedId, asset.imageId), asset.bytes, { contentType: "image/webp", upsert: false, cacheControl: "0" });
    if (upload.error) return recover();
    uploaded.push(asset.imageId);
  }
  if (id || uploaded.length) {
    const patch = id ? { ...payload, photo_ids: [...keep, ...uploaded] } : { photo_ids: uploaded };
    const saved = await client.from("listings").update(patch).eq("id", persistedId).eq("owner_id", user.id).select("id").maybeSingle();
    if (saved.error || !saved.data) return recover();
  }
  revalidatePath("/phong-tro");
  revalidatePath(`/phong-tro/${slug}`);
  redirect("/chu-tro?notice=da-luu");
}

export async function setAvailability(id: string, _state: Result, form: FormData): Promise<Result> {
  const account = await currentRole();
  const next = availability.safeParse(form.get("availability"));
  if (account?.role !== "landlord" || !next.success || !photoId.safeParse(id).success) return msg("Không được cập nhật tin này.");
  const { data, error } = await account.client.from("listings").update({ availability: next.data, ...fresh() }).eq("id", id).eq("owner_id", account.user.id).select("slug").maybeSingle();
  if (error || !data) return msg("Không cập nhật được tình trạng.");
  revalidatePath("/phong-tro");
  revalidatePath(`/phong-tro/${data.slug}`);
  revalidatePath("/chu-tro");
  return { done: "Đã cập nhật tình trạng và ngày xác nhận." };
}

export async function review(id: string, _state: Result, form: FormData): Promise<Result> {
  const account = await currentRole();
  const decision = transition.safeParse(form.get("decision"));
  const note = String(form.get("note") ?? "").trim();
  if (account?.role !== "admin" || !decision.success || !photoId.safeParse(id).success) return msg("Không có quyền duyệt tin.");
  if (note.length > 1000 || (decision.data !== "approved" && !note)) return msg("Nhập lý do từ chối hoặc ẩn, tối đa 1.000 ký tự.");
  const { error } = await account.client.rpc("moderate_listing", { target_id: id, decision: decision.data, note: note || null });
  if (error) return msg("Không lưu được quyết định. Tin có thể đã đổi trạng thái.");
  revalidatePath("/phong-tro");
  revalidatePath("/admin");
  redirect("/admin?notice=da-duyet");
}

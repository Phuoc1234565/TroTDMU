"use server";
import { currentRole, visibleListing } from "@/features/listings/data";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const idType = z.uuid();
const phoneType = /^\+?[0-9]{9,15}$/;
export type InteractionState = { message?: string; error?: string; phone?: string; saved?: boolean };

export async function toggleFavorite(slug: string,_old:InteractionState,form:FormData):Promise<InteractionState> {
  const acc = await currentRole();
  if (!acc) return { error:"Bạn cần đăng nhập để lưu phòng." };
  const id = idType.safeParse(form.get("id"));
  if (!id.success) return {error:"Mã phòng không hợp lệ."};
  if (form.get("intent")==="remove") {
    const drop = await acc.client.from("room_favorites").delete().eq("listing_id",id.data).eq("user_id",acc.user.id);
    if(drop.error) return {error:"Chưa bỏ lưu được phòng."};
    revalidatePath("/da-luu"); revalidatePath("/phong-tro/"+slug);
    return {saved:false,message:"Đã bỏ lưu phòng."};
  }
  const listing = await visibleListing(slug);
  if (!listing || listing.id !== id.data) return {error:"Tin này không còn công khai."};
  const add = await acc.client.from("room_favorites").insert({listing_id:listing.id});
  if(add.error && add.error.code!=="23505") return {error:"Chưa lưu được phòng."};
  revalidatePath("/da-luu"); revalidatePath("/phong-tro/"+slug);
  return {saved:true,message:"Đã lưu phòng."};
}
export async function sendReport(slug:string,_old:InteractionState,form:FormData):Promise<InteractionState> {
  const acc = await currentRole();
  if(!acc) return {error:"Bạn cần đăng nhập để báo cáo."};
  const reason=z.enum(["unavailable","incorrect","unsafe","other"]).safeParse(form.get("reason"));
  const detail=String(form.get("detail")??"").trim();
  if(!reason.success || detail.length>350) return {error:"Chọn lý do và ghi chú tối đa 350 ký tự."};
  const listing=await visibleListing(slug);
  if(!listing) return {error:"Tin này không còn công khai."};
  const {error}=await acc.client.from("room_reports").insert({listing_id:listing.id,reason:reason.data,detail});
  if(error?.code==="23505") return {error:"Bạn đã gửi báo cáo cho tin này."};
  return error ? {error:"Chưa gửi được báo cáo."} : {message:"Đã gửi quản trị xem xét. Tin không tự bị ẩn."};
}
export async function revealContact(slug:string):Promise<InteractionState> {
  const account=await currentRole();
  if(!account) return {error:"Bạn cần đăng nhập để xem liên hệ."};
  const listing=await visibleListing(slug);
  if(!listing || listing.is_demo || listing.availability!=="available") return {error:"Phòng này không mở liên hệ."};
  const {data,error}=await account.client.rpc("reveal_room_contact",{room:listing.id});
  if(error || !data) return {error:"Chưa tải được liên hệ."};
  if(data.status==="limited") return {error:"Bạn đã xem nhiều lần. Thử lại sau một phút."};
  return data.status==="ok" && typeof data.phone==="string" && phoneType.test(data.phone)
    ? {phone:data.phone} : {error:"Chủ trọ chưa mở số liên hệ."};
}
export async function saveContact(id:string,_old:InteractionState,form:FormData):Promise<InteractionState> {
  const acc=await currentRole();
  if(acc?.role!=="landlord" || !idType.safeParse(id).success) return {error:"Bạn không có quyền sửa liên hệ tin này."};
  const raw=String(form.get("phone")??"").trim().replace(/[ .()-]/g,"");
  const removing=form.get("intent")==="remove";
  if(!removing && !phoneType.test(raw)) return {error:"Nhập số điện thoại hợp lệ (9–15 chữ số)."};
  const {data,error}=await acc.client.rpc("set_room_contact",{room:id,new_phone:removing?null:raw});
  if(error || !data) return {error:"Không lưu được liên hệ."};
  return {message:removing?"Đã gỡ số liên hệ.":"Đã lưu số liên hệ riêng."};
}
export async function resolveReport(id:string,_old:InteractionState,form:FormData):Promise<InteractionState> {
  const acc=await currentRole();
  const status=z.enum(["resolved","dismissed"]).safeParse(form.get("status"));
  if(acc?.role!=="admin" || !status.success || !idType.safeParse(id).success) return {error:"Không có quyền xử lý báo cáo."};
  const r=await acc.client.from("room_reports").update({status:status.data,resolved_at:new Date().toISOString()}).eq("id",id).eq("status","open").select("id").maybeSingle();
  if(r.error || !r.data) return {error:"Báo cáo không còn chờ xử lý."};
  revalidatePath("/admin/bao-cao");
  return {message:"Đã xử lý báo cáo."};
}

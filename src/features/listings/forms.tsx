"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { review, saveListing, setAvailability, type Result } from "./actions";
import type { ManagedListing } from "./data";
import { amenities, amenityKeys } from "@/features/search/filters";

const empty: Result = {};
function Feedback({ state }: { state: Result }) {
  return <>{state.error && <p className="listing-error" role="alert">{state.error}</p>}{state.done && <p role="status">{state.done}</p>}</>;
}
const money = [
  ["rent_vnd", "Tiền thuê / tháng", true],
  ["deposit_vnd", "Tiền cọc", false],
  ["recurring_vnd", "Phí định kỳ / tháng", false],
  ["one_time_vnd", "Phí một lần khi vào", false],
  ["electricity_unit_vnd", "Điện / kWh", false],
  ["water_unit_vnd", "Nước / m³", false],
] as const;
export function ListingForm({ item, campuses, photos, photosEnabled }: { item?: ManagedListing; campuses: { id: string; name: string }[]; photos?: React.ReactNode; photosEnabled: boolean }) {
  const [state, action, pending] = useActionState(saveListing.bind(null, item?.id ?? null), empty);
  return <form className="listing-form listing-surface" action={action}>
    <label>Tiêu đề<input name="title" required minLength={6} maxLength={140} defaultValue={item?.title} /></label>
    <label>Mô tả<textarea name="description" required minLength={10} maxLength={4000} defaultValue={item?.description} /></label>
    <div className="listing-grid-two">
      <label>Cơ sở<select name="campus_id" aria-label="Cơ sở" required defaultValue={item?.campus_id ?? ""}><option value="" disabled>Chọn cơ sở</option>{campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Khu vực<input name="area" required minLength={2} maxLength={120} placeholder="Ví dụ: khu Phú Lợi" defaultValue={item?.area} /></label>
    </div>
    <fieldset><legend>Vị trí xấp xỉ</legend><p>Chỉ nhập tọa độ chung của khu vực, không nhập địa chỉ chính xác hay vị trí cửa phòng.</p>
      <div className="listing-grid-two">
        <label>Vĩ độ gần đúng<input name="approx_lat" required type="number" min={-90} max={90} step="0.01" placeholder="10.99" defaultValue={item?.approx_lat} /></label>
        <label>Kinh độ gần đúng<input name="approx_lng" required type="number" min={-180} max={180} step="0.01" placeholder="106.66" defaultValue={item?.approx_lng} /></label>
      </div>
    </fieldset>
    <fieldset><legend>Chi phí (VND)</legend><p>Điền 0 nếu chắc chắn miễn phí. Để trống nếu chưa biết. Đừng ghi số điện thoại hay địa chỉ chi tiết trong mô tả.</p>
      <div className="listing-grid-two">{money.map(([key, title, required]) => <label key={key}>{title}<input required={required} type="number" min={required ? 1 : 0} step="1" name={key} defaultValue={item?.[key] ?? ""} /></label>)}</div>
    </fieldset>
    <fieldset><legend>Tiện nghi</legend><div className="search-amenities">{amenityKeys.map((key) => <label className="listing-check" key={key}><input type="checkbox" name="amenities" value={key} defaultChecked={item?.amenities.includes(key)}/>{amenities[key]}</label>)}</div></fieldset>
    <fieldset><legend>Ảnh phòng</legend>{photos}<label>Chọn ảnh phòng<input name="photos" type="file" disabled={!photosEnabled} multiple accept="image/jpeg,image/png,image/webp" /></label><p>Tối đa 3 ảnh, mỗi ảnh 2 MB và mỗi lượt gửi tối đa 3,5 MB. Chỉ dùng ảnh bạn có quyền đăng; ảnh chờ duyệt không công khai.</p>{!photosEnabled && <p>Kho ảnh chưa bật trên môi trường này. Bạn vẫn có thể lưu tin không kèm ảnh.</p>}</fieldset>
    <label className="listing-check"><input name="is_demo" type="checkbox" defaultChecked={item?.is_demo} /> Đây là tin mẫu, không phải phòng thật</label>
    <Feedback state={state}/><Button disabled={pending || campuses.length === 0}>{pending ? "Đang lưu…" : "Lưu và gửi duyệt"}</Button>
  </form>;
}
export function AvailabilityForm({ item }: { item: ManagedListing }) {
  const [state, action, pending] = useActionState(setAvailability.bind(null, item.id), empty);
  return <form className="listing-inline" action={action}>
    <select name="availability" aria-label={`Tình trạng của ${item.title}`} defaultValue={item.availability}><option value="available">Còn phòng</option><option value="rented">Đã thuê</option></select>
    <Button variant="outline" disabled={pending}>{pending ? "Đang lưu…" : "Cập nhật tình trạng"}</Button>
    <Feedback state={state}/>
  </form>;
}
export function ReviewForm({ item }: { item: ManagedListing }) {
  const [state, action, pending] = useActionState(review.bind(null, item.id), empty);
  if (!["pending", "approved"].includes(item.review_status)) return null;
  return <form className="listing-form listing-review" action={action}>
    <label>Lý do nội bộ <textarea name="note" maxLength={1000} placeholder="Bắt buộc nếu từ chối hoặc ẩn tin" /></label>
    <Feedback state={state}/>
    <div className="listing-inline">{item.review_status === "pending" ? <>
      <Button name="decision" value="approved" disabled={pending}>Duyệt tin</Button>
      <Button variant="outline" name="decision" value="rejected" disabled={pending}>Từ chối</Button>
    </> : <Button variant="outline" name="decision" value="hidden" disabled={pending}>Ẩn tin</Button>}</div>
  </form>;
}

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { House } from "lucide-react";
import { visibleListings } from "@/features/listings/data";
import { RoomCard } from "@/features/listings/presentation";
export const metadata = { title: "Phòng trọ" };
export const dynamic = "force-dynamic";
export default async function Listings({ searchParams }: { searchParams: Promise<{ "trang-thai"?: string; "gia-toi-da"?: string; xep?: string }> }) {
  const params = await searchParams;
  const onlyVacant = params["trang-thai"] === "con-trong";
  const raw = params["gia-toi-da"];
  const max = typeof raw === "string" && /^\d{1,9}$/.test(raw) ? Number(raw) : null;
  const sort = params.xep === "gia-tang" ? "gia-tang" : "moi";
  const listings = await visibleListings();
  const items = listings?.filter((item) => (!onlyVacant || item.availability === "available") && (max === null || item.rent_vnd <= max)) ?? null;
  if (sort === "gia-tang") items?.sort((a, b) => a.rent_vnd - b.rent_vnd);
  return <section className="subpage listing-stack">
    <div className="student-trail"><Link href="/" className="back">← Trang chủ</Link><Link href="/tai-khoan" className="back">Góc sinh viên →</Link></div>
    <div className="listing-heading"><div><div className="eyebrow">Quanh trường TDMU</div><h1>{onlyVacant ? "Phòng còn trống" : "Phòng trọ"}</h1><p>Xem tình trạng phòng, ngày xác nhận và chi phí trước khi đi xem.</p></div>{items && items.length > 0 && <span className="listing-badge">{items.length} tin hiển thị</span>}</div>
    <nav className="student-tabs" aria-label="Trạng thái phòng">
      <Link href="/phong-tro?trang-thai=con-trong" aria-current={onlyVacant ? "page" : undefined}>Còn phòng</Link>
      <Link href="/phong-tro" aria-current={!onlyVacant ? "page" : undefined}>Tất cả phòng</Link>
    </nav>
    <form action="/phong-tro" method="get" className="student-budget rental-filters">
      {onlyVacant && <input type="hidden" name="trang-thai" value="con-trong"/>}
      <label>Tiền thuê tối đa (₫/tháng)<input type="number" min="0" max="999999999" step="1" name="gia-toi-da" defaultValue={max ?? ""} placeholder="Chưa chọn mức giá"/></label>
      <label>Sắp xếp<select name="xep" defaultValue={sort}><option value="moi">Xác nhận gần nhất</option><option value="gia-tang">Tiền thuê thấp trước</option></select></label>
      <Button type="submit">Áp dụng</Button>
      {(max !== null || sort !== "moi") && <Link href={onlyVacant ? "/phong-tro?trang-thai=con-trong" : "/phong-tro"} className="back">Bỏ lọc</Link>}
    </form>
    {!items ? <div className="empty"><h2>Chưa tải được tin phòng</h2><p>Vui lòng quay lại sau.</p></div> : items.length === 0 ?
      <div className="empty"><House size={36}/><h2>{max !== null ? "Không có phòng khớp mức giá" : onlyVacant ? "Chưa có tin còn phòng" : "Chưa có tin phòng được duyệt"}</h2><p>{max !== null ? "Thử tăng mức tiền thuê tối đa hoặc bỏ lọc." : "Tin mới sẽ xuất hiện ở đây sau khi được duyệt."}</p></div> :
      <div className="room-grid">{items.map((item) => <RoomCard item={item} key={item.id}/>)}</div>}
  </section>;
}

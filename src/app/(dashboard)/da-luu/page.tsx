import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, ArrowRight } from "lucide-react";
import { currentRole, guestClient, type Listing } from "@/features/listings/data";
import { RoomCard } from "@/features/listings/presentation";
import { Favorite } from "@/features/interactions/forms";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Phòng đã lưu",
  robots: { index: false, follow: false },
};

export default async function SavedRooms() {
  const acc = await currentRole();
  if (!acc) redirect("/dang-nhap?next=%2Fda-luu");
  const saved = await acc.client
    .from("room_favorites")
    .select("listing_id,created_at")
    .eq("user_id", acc.user.id)
    .order("created_at", { ascending: false })
    .limit(48);
  const ids = (saved.data ?? []).map((r) => r.listing_id);
  const g = guestClient();
  const result =
    ids.length && g
      ? await g.from("public_listings").select("*").in("id", ids)
      : { data: [], error: null };
  const rooms = new Map(((result.data ?? []) as unknown as Listing[]).map((l) => [l.id, l]));

  return (
    <section className="subpage listing-stack">
      <div className="student-trail">
        <Link href="/phong-tro" className="back">
          ← Tìm phòng
        </Link>
        <Link href="/tai-khoan" className="back">
          Góc sinh viên →
        </Link>
      </div>

      <div className="listing-heading">
        <div>
          <div className="eyebrow">DANH SÁCH CÁ NHÂN</div>
          <h1>Phòng đã lưu</h1>
          <p>
            Danh sách chỉ hiển thị trên tài khoản của bạn. Bạn có thể bấm So sánh trên từng phòng để
            đối chiếu chi phí.
          </p>
        </div>
        <span className="listing-badge">{ids.length} phòng đang lưu</span>
      </div>

      {saved.error || result.error ? (
        <p role="alert" className="listing-notice">
          Chưa tải được phòng đã lưu.
        </p>
      ) : !ids.length ? (
        <div className="empty">
          <Bookmark size={32} aria-hidden="true" />
          <h2>Bạn chưa lưu phòng nào</h2>
          <p>Khi xem danh sách phòng trọ, hãy bấm nút Lưu phòng để giữ lại những nơi bạn thích.</p>
          <Link href="/phong-tro?trang-thai=con-trong" className="button button-primary">
            Tìm phòng còn trống <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="room-grid">
          {ids.map((id) => {
            const room = rooms.get(id);
            return (
              <div className="listing-stack" key={id}>
                {room ? (
                  <RoomCard item={room} />
                ) : (
                  <div className="listing-surface">
                    <p>Tin này không còn công khai hoặc đã hết hạn hiển thị.</p>
                  </div>
                )}
                <Favorite id={id} slug={room?.slug ?? ""} initial />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

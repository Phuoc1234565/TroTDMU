import Link from "next/link";
import { House } from "lucide-react";
export const metadata = { title: "Phòng trọ" };
export default function Listings() {
  return (
    <section className="subpage">
      <Link href="/" className="back">
        ← Trang chủ
      </Link>
      <h1>Phòng trọ</h1>
      <div className="empty">
        <House size={36} />
        <h2>Chưa có tin phòng trong bản giới thiệu</h2>
        <p>Khi mở danh sách, bạn có thể xem thông tin từng phòng tại đây.</p>
      </div>
    </section>
  );
}

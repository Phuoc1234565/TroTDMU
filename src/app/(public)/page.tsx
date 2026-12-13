import Link from "next/link";
import Image from "next/image";
import { ArrowRight, DoorOpen, FileText, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { visibleListings } from "@/features/listings/data";
import { RoomCard } from "@/features/listings/presentation";

import { publicMetadata, siteDescription } from "@/lib/seo";
export const metadata = publicMetadata({path: "/", title: "Tìm phòng trọ quanh trường", description: siteDescription});
export const dynamic = "force-dynamic";
export default async function Home() {
  const rooms = await visibleListings();
  const available = rooms?.filter((room) => !room.is_demo && room.availability === "available").slice(0, 3) ?? [];
  return <div className="rental-home">
    <section className="rental-hero" aria-labelledby="home-title">
      <div className="rental-copy">
        <p className="rental-kicker">TRỌ TDMU · NHÀ TRỌ GIA ĐÌNH</p>
        <h1 id="home-title">Một chỗ ở cho <em>những ngày đi học.</em></h1>
        <p>Xem phòng còn trống và các khoản cần chuẩn bị. Nếu đang ở trọ, bạn có thể xem hợp đồng, số điện nước và hóa đơn trong tài khoản.</p>
        <div className="rental-actions">
          <Button asChild><Link href="/phong-tro?trang-thai=con-trong">Xem phòng trọ <ArrowRight size={18} aria-hidden="true"/></Link></Button>
          <Link href="/tai-khoan" className="back">Tôi đang thuê phòng <ArrowRight size={15} aria-hidden="true"/></Link>
        </div>
      </div>
      <figure className="rental-picture">
        <Image src="/room-illustration.svg" alt="" width={640} height={470} priority/>
        <figcaption>Minh họa, không phải ảnh phòng cho thuê</figcaption>
      </figure>
    </section>
    <section className="rental-vacancies" aria-labelledby="home-rooms">
      <p className="rental-kicker"><DoorOpen size={16} aria-hidden="true"/> DÀNH CHO NGƯỜI TÌM TRỌ</p>
      <h2 id="home-rooms">Phòng còn trống</h2>
      {available.length ? <div className="room-grid">{available.map((item) => <RoomCard key={item.id} item={item}/>)}</div> :
        <p>{rooms === null ? "Chưa tải được danh sách phòng. Bạn có thể thử lại ở trang Phòng trống." : "Chưa có tin phòng thật đang mở. Tin mẫu chỉ dùng để thử giao diện."}</p>}
    </section>
    <section className="rental-resident" aria-labelledby="home-resident">
      <div><p className="rental-kicker">DÀNH CHO NGƯỜI ĐANG THUÊ</p><h2 id="home-resident">Mọi khoản tiền ở một chỗ.</h2><p>Đăng nhập để xem thông tin riêng của phòng bạn.</p></div>
      <Link href="/tai-khoan?muc=hop-dong"><FileText size={22} aria-hidden="true"/> Hợp đồng <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link href="/tai-khoan?muc=hoa-don"><Receipt size={22} aria-hidden="true"/> Hóa đơn <ArrowRight size={17} aria-hidden="true"/></Link>
    </section>
  </div>;
}

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, DoorOpen, FileText, Receipt, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { visibleListings } from "@/features/listings/data";
import { RoomCard } from "@/features/listings/presentation";
import { publicMetadata, siteDescription } from "@/lib/seo";

export const metadata = publicMetadata({
  path: "/",
  title: "Tìm phòng trọ quanh trường",
  description: siteDescription,
});
export const dynamic = "force-dynamic";

const quickPresets = [
  { label: "Dưới 1,5 triệu", href: "/phong-tro?trang-thai=con-trong&gia-toi-da=1500000" },
  { label: "Dưới 2 triệu", href: "/phong-tro?trang-thai=con-trong&gia-toi-da=2000000" },
  { label: "Có máy lạnh", href: "/phong-tro?trang-thai=con-trong&tien-nghi=ac" },
  { label: "WC riêng", href: "/phong-tro?trang-thai=con-trong&tien-nghi=private-bath" },
  { label: "Gần trường ≤ 2 km", href: "/phong-tro?trang-thai=con-trong&ban-kinh=2&xep=gan-nhat" },
];

export default async function Home() {
  const rooms = await visibleListings();
  const available =
    rooms?.filter((room) => !room.is_demo && room.availability === "available").slice(0, 3) ?? [];

  return (
    <div className="rental-home">
      <section className="rental-hero" aria-labelledby="home-title">
        <div className="rental-copy">
          <p className="rental-kicker">TRỌ TDMU · NHÀ TRỌ GIA ĐÌNH</p>
          <h1 id="home-title">
            Một chỗ ở cho <em>những ngày đi học.</em>
          </h1>
          <p>
            Xem phòng còn trống và biết trước tiền thuê, tiền cọc, điện nước trước khi đi xem. Nếu
            đang ở trọ, bạn có thể xem hợp đồng và hóa đơn ngay trong tài khoản.
          </p>
          <div className="rental-actions">
            <Button asChild>
              <Link href="/phong-tro?trang-thai=con-trong">
                Xem phòng trọ <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </Button>
            <Link href="/tai-khoan" className="back">
              Tôi đang thuê phòng <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <figure className="rental-picture">
          <Image src="/room-illustration.svg" alt="" width={640} height={470} priority />
          <figcaption>Minh họa, không phải ảnh phòng cho thuê</figcaption>
        </figure>
      </section>

      <section className="quick-search-card" aria-labelledby="quick-search-title">
        <div className="preset-title" id="quick-search-title">
          <Search size={17} aria-hidden="true" />
          <span>Tìm nhanh phòng trọ quanh TDMU (gõ khu vực hoặc bấm gợi ý bên dưới)</span>
        </div>
        <form action="/phong-tro" method="get" className="quick-search-form">
          <input type="hidden" name="trang-thai" value="con-trong" />
          <input
            name="q"
            maxLength={80}
            aria-label="Tìm nhanh theo khu vực hoặc đặc điểm phòng"
            placeholder="Ví dụ: Phú Lợi, có gác, máy lạnh, ban công..."
          />
          <Button type="submit">
            <Search size={17} aria-hidden="true" /> Tìm ngay
          </Button>
        </form>
        <div className="preset-chips" aria-label="Gợi ý tìm nhanh một chạm">
          {quickPresets.map((preset) => (
            <Link key={preset.href} href={preset.href} className="preset-chip">
              <Sparkles size={14} aria-hidden="true" />
              {preset.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="rental-vacancies" aria-labelledby="home-rooms">
        <p className="rental-kicker">
          <DoorOpen size={16} aria-hidden="true" /> DÀNH CHO NGƯỜI TÌM TRỌ
        </p>
        <h2 id="home-rooms">Phòng còn trống</h2>
        {available.length ? (
          <div className="room-grid">
            {available.map((item) => (
              <RoomCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p>
            {rooms === null
              ? "Chưa tải được danh sách phòng. Bạn có thể thử lại ở trang Phòng trống."
              : "Chưa có tin phòng thật đang mở. Tin mẫu chỉ dùng để thử giao diện."}
          </p>
        )}
      </section>

      <section aria-labelledby="guide-steps-title" className="rental-vacancies">
        <p className="rental-kicker">DỄ DÙNG CHO MỌI NGƯỜI</p>
        <h2 id="guide-steps-title">3 bước tìm trọ rõ ràng, không lo chi phí ẩn</h2>
        <div className="step-grid">
          <article className="step-card">
            <span className="step-num">1</span>
            <h3>Chọn mức giá & khu vực</h3>
            <p>
              Gõ tên đường, khu vực (kể cả không dấu) hoặc bấm nút chọn nhanh theo ngân sách của bạn.
            </p>
          </article>
          <article className="step-card">
            <span className="step-num">2</span>
            <h3>Xem tổng tiền & so sánh</h3>
            <p>
              Trang chi tiết tách sẵn tiền thuê, tiền cọc và ước tính điện nước mỗi tháng. Có thể
              chọn tối đa 3 phòng để đặt cạnh nhau.
            </p>
          </article>
          <article className="step-card">
            <span className="step-num">3</span>
            <h3>Lưu lại & gọi trực tiếp</h3>
            <p>
              Đăng nhập tài khoản để lưu phòng ưng ý, xem số điện thoại chủ trọ và mang theo
              checklist khi đi xem phòng.
            </p>
          </article>
        </div>
      </section>

      <section className="rental-resident" aria-labelledby="home-resident">
        <div>
          <p className="rental-kicker">DÀNH CHO NGƯỜI ĐANG THUÊ</p>
          <h2 id="home-resident">Mọi khoản tiền ở một chỗ.</h2>
          <p>Đăng nhập để xem hợp đồng, chỉ số điện nước và hóa đơn hàng tháng của phòng bạn.</p>
        </div>
        <Link href="/tai-khoan?muc=hop-dong">
          <FileText size={20} aria-hidden="true" /> Hợp đồng{" "}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <Link href="/tai-khoan?muc=hoa-don">
          <Receipt size={20} aria-hidden="true" /> Hóa đơn{" "}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

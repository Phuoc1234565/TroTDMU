import Link from "next/link";
import { ArrowRight, Calculator, FileText, House, MapPin, Receipt, UserRound, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { visibleListings } from "@/features/listings/data";
import { Badges, dateLabel, Photo } from "@/features/listings/presentation";
import { estimate, vnd } from "@/features/listings/costs";
import { PrivateView, TenantPortal } from "@/features/tenancy/portal";
import { BudgetTool, StudentNameForm, VisitChecklist } from "./tools";

const views = [
  ["phong", "/tai-khoan", "Khám phá", House],
  ["hop-dong", "/tai-khoan?muc=hop-dong", "Hợp đồng", FileText],
  ["dien-nuoc", "/tai-khoan?muc=dien-nuoc", "Điện nước", Zap],
  ["hoa-don", "/tai-khoan?muc=hoa-don", "Hóa đơn", Receipt],
  ["chi-phi", "/tai-khoan?muc=chi-phi", "Chi phí & đi xem", Calculator],
  ["ho-so", "/tai-khoan?muc=ho-so", "Hồ sơ", UserRound],
] as const;
export type StudentView = typeof views[number][0];

async function StudentRooms({ name }: { name?: string }) {
  const listings = await visibleListings();
  const recent = listings?.filter((item) => item.availability === "available").slice(0, 3) ?? [];
  return <>
    <section className="student-hero student-hero-compact" aria-labelledby="student-title">
      <div>
        <p className="eyebrow"><span/> Phòng trọ quanh TDMU</p>
        <h1 id="student-title">Tìm phòng hợp túi tiền</h1>
        <p>{name && <strong className="student-welcome">Chào {name}! </strong>}Xem phòng còn trống và tính trước tiền thuê, điện nước, tiền cọc.</p>
        <div className="student-actions">
          <Button asChild><Link href="/phong-tro?trang-thai=con-trong">Xem danh sách phòng <ArrowRight size={17} aria-hidden="true"/></Link></Button>
        </div>
      </div>
      <div className="student-hero-art" aria-hidden="true"><House strokeWidth={1.25}/><MapPin size={25}/></div>
    </section>
    <section aria-labelledby="phong-moi-label" className="listing-stack">
      <div className="student-section">
        <div><h2 id="phong-moi-label">Phòng còn trống</h2><p>Ưu tiên tin được xác nhận gần đây nhất.</p></div>
        <Link href="/phong-tro" className="back">Xem tất cả <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      {!recent.length ? (
        <div className="student-empty"><House size={23} aria-hidden="true"/><div>
          <h3>{listings === null ? "Chưa tải được danh sách" : "Chưa có tin còn phòng"}</h3>
          <p>{listings === null ? "Bạn có thể mở danh sách để thử lại." : "Tin sẽ hiện ở đây khi phòng còn trống và đã được duyệt."}</p>
        </div></div>
      ) : (
        <div className="student-room-grid">
          {recent.map((item) => {
            const costs = estimate(item);
            return <article className="student-room" key={item.id}>
              <Photo item={item} photo={item.photo_ids[0]}/>
              <div className="student-room-body">
                <Badges item={item}/>
                <h3><Link href={`/phong-tro/${item.slug}`}>{item.title}</Link></h3>
                <p className="student-location"><MapPin size={15} aria-hidden="true"/>{item.area}</p>
                <div className="student-room-price"><strong>{vnd(costs.monthly)}</strong> <small>/ tháng ước tính</small></div>
                {costs.monthlyMissing.length > 0 && <p>Chưa gồm {costs.monthlyMissing.join(", ")}.</p>}
                <p>Xác nhận {dateLabel(item.confirmed_at)}</p>
                <Link href={`/phong-tro/${item.slug}`} className="back" aria-label={`Xem chi phí: ${item.title}`}>Xem chi phí <ArrowRight size={15} aria-hidden="true"/></Link>
              </div>
            </article>;
          })}
        </div>
      )}
    </section>
  </>;
}

export function StudentHome({ email, name, view, userId }: { email?: string; name?: string; view: StudentView; userId: string }) {
  return <div className="student-home">
    <nav className="student-tabs" aria-label="Điều hướng góc sinh viên">
      {views.map(([key, href, label, Icon]) =>
        <Link key={key} href={href} aria-current={view === key ? "page" : undefined}><Icon size={17} aria-hidden="true"/>{label}</Link>)}
    </nav>
    {view === "phong" ? <StudentRooms name={name}/> : view === "chi-phi" ? <>
      <div className="student-page-title"><h1>Chi phí & đi xem phòng</h1><p>Tính tiền mỗi tháng, tiền cần chuẩn bị và ghi lại những điều cần kiểm tra.</p></div>
      <div className="student-bottom"><BudgetTool/><VisitChecklist/></div>
    </> : view !== "ho-so" ? <TenantPortal view={view satisfies PrivateView} userId={userId}/> : <>
      <div className="student-page-title"><h1>Hồ sơ của tôi</h1><p>Quản lý tên hiển thị và phiên đăng nhập.</p></div>
      <section id="ho-so" className="student-note student-profile student-anchor" aria-labelledby="student-profile-title">
        <div className="student-note-title"><UserRound size={22} aria-hidden="true"/><h2 id="student-profile-title">Thông tin tài khoản</h2></div>
        <p className="student-email">{email}</p>
        <p>Vai trò · Sinh viên</p>
        <details className="tenant-link-code"><summary>Mã liên kết người thuê</summary><p>Chỉ gửi mã này cho chủ trọ để gắn hợp đồng vào đúng tài khoản.</p><code>{userId}</code></details>
        <StudentNameForm name={name ?? ""}/>
        <form action={signOut}><Button variant="outline">Đăng xuất</Button></form>
      </section>
    </>}
  </div>;
}

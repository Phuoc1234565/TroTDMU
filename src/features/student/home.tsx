import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Calculator,
  ChevronRight,
  Compass,
  FileText,
  House,
  MapPin,
  Receipt,
  UserRound,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { visibleListings } from "@/features/listings/data";
import { Badges, dateLabel, Photo } from "@/features/listings/presentation";
import { estimate, vnd } from "@/features/listings/costs";
import { PrivateView, TenantPortal } from "@/features/tenancy/portal";
import { BudgetTool, CopyCodeButton, StudentNameForm, VisitChecklist } from "./tools";
import styles from "./student.module.css";

const views = [
  ["phong", "/tai-khoan", "Khám phá", Compass],
  ["hop-dong", "/tai-khoan?muc=hop-dong", "Hợp đồng", FileText],
  ["dien-nuoc", "/tai-khoan?muc=dien-nuoc", "Điện nước", Zap],
  ["hoa-don", "/tai-khoan?muc=hoa-don", "Hóa đơn", Receipt],
  ["chi-phi", "/tai-khoan?muc=chi-phi", "Chi phí & đi xem", Calculator],
  ["ho-so", "/tai-khoan?muc=ho-so", "Hồ sơ", UserRound],
] as const;

export type StudentView = (typeof views)[number][0];

async function StudentRooms({ name }: { name?: string }) {
  const listings = await visibleListings();
  const recent = listings?.filter((item) => item.availability === "available").slice(0, 3) ?? [];
  const roomsHref = "/phong-tro?trang-thai=con-trong";
  return (
    <>
      <section className={styles.hero} aria-labelledby="student-title">
        <div className={styles.heroCopy}>
          <p className={styles.hello}>
            <span aria-hidden="true" />
            {name ? `Chào ${name}` : "Chào bạn"}
          </p>
          <h1 id="student-title">
            Tìm chỗ ở,
            <br />
            tính trước chi phí
          </h1>
          <p>
            Khám phá phòng gần TDMU, xem tiền thuê và dự trù điện nước trước khi hẹn đi xem.
          </p>
          <div className={styles.actions}>
            <Button asChild>
              <Link href={roomsHref}>
                Xem phòng trống <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <Image src="/room-illustration.svg" alt="" width={640} height={470} />
          <span>Ảnh minh họa</span>
        </div>
      </section>

      <section aria-labelledby="phong-moi-label" className={styles.roomSection}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>TÌM PHÒNG</p>
            <h2 id="phong-moi-label">Phòng còn trống</h2>
            <p>Tin được xác nhận gần đây, kèm giá thuê và ước tính mỗi tháng.</p>
          </div>
          <Link href={roomsHref} className={styles.textLink}>
            Xem tất cả <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {!recent.length ? (
          <div className={styles.empty}>
            <span className={styles.icon}>
              <House size={22} aria-hidden="true" />
            </span>
            <div>
              <h3>{listings === null ? "Chưa tải được danh sách" : "Chưa có tin còn phòng"}</h3>
              <p>
                {listings === null
                  ? "Bạn có thể mở danh sách phòng để thử lại."
                  : "Phòng đã duyệt sẽ hiện ở đây khi được xác nhận còn trống."}
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.roomGrid}>
            {recent.map((item) => {
              const costs = estimate(item);
              const href = `/phong-tro/${item.slug}`;
              return (
                <article className={styles.room} key={item.id}>
                  <div className={styles.roomMedia}>
                    <Photo item={item} photo={item.photo_ids[0]} />
                  </div>
                  <div className={styles.roomBody}>
                    <Badges item={item} />
                    <h3>
                      <Link href={href}>{item.title}</Link>
                    </h3>
                    <p className={styles.location}>
                      <MapPin size={15} aria-hidden="true" />
                      {item.area}
                    </p>
                    <dl className={styles.prices}>
                      <div>
                        <dt>Tiền thuê/tháng</dt>
                        <dd>{vnd(item.rent_vnd)}</dd>
                      </div>
                      <div>
                        <dt>Ước tính/tháng</dt>
                        <dd>{vnd(costs.monthly)}</dd>
                      </div>
                    </dl>
                    {costs.monthlyMissing.length > 0 && (
                      <p className={styles.missing}>Chưa gồm {costs.monthlyMissing.join(", ")}.</p>
                    )}
                    <div className={styles.roomFoot}>
                      <small>Xác nhận {dateLabel(item.confirmed_at)}</small>
                      <Link
                        href={href}
                        aria-label={`Xem chi phí: ${item.title}`}
                        className={styles.textLink}
                      >
                        Xem chi phí <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Link className={styles.budgetLink} href="/tai-khoan?muc=chi-phi">
        <span className={styles.icon}>
          <Calculator size={22} aria-hidden="true" />
        </span>
        <span>
          <strong>Tính thử ngân sách</strong>
          <small>So tiền thuê, tiền cọc và phí cần chuẩn bị trước khi đi xem.</small>
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </Link>
      <Link className={styles.budgetLink} href="/da-luu">
        <span className={styles.icon}>
          <Bookmark size={22} aria-hidden="true" />
        </span>
        <span>
          <strong>Phòng đã lưu</strong>
          <small>Xem lại những phòng bạn đang cân nhắc và so sánh chi phí.</small>
        </span>
        <ChevronRight size={20} aria-hidden="true" />
      </Link>
    </>
  );
}

export function StudentHome({
  email,
  name,
  view,
  userId,
}: {
  email?: string;
  name?: string;
  view: StudentView;
  userId: string;
}) {
  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => Array.from(part)[0])
      .join("")
      .toLocaleUpperCase("vi") || "SV";
  return (
    <div className={styles.shell}>
      <aside className={styles.rail}>
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            {initials}
          </span>
          <div>
            <strong>Góc sinh viên</strong>
            <small>TrọTDMU</small>
          </div>
        </div>
        <nav className={styles.nav} aria-label="Điều hướng góc sinh viên">
          {views.map(([key, href, label, Icon]) => (
            <Link key={key} href={href} aria-current={view === key ? "page" : undefined}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <p className={styles.railNote}>
          <House size={17} aria-hidden="true" /> Từ lúc tìm phòng đến khi dọn vào.
        </p>
      </aside>
      <div className={styles.workspace}>
        {view === "phong" ? (
          <StudentRooms name={name} />
        ) : view === "chi-phi" ? (
          <>
            <div className="student-page-title">
              <p className={styles.kicker}>CHUẨN BỊ THUÊ</p>
              <h1>Chi phí & đi xem phòng</h1>
              <p>Tách khoản cần chuẩn bị khi vào ở khỏi chi phí mỗi tháng.</p>
            </div>
            <div className="student-bottom">
              <BudgetTool />
              <VisitChecklist />
            </div>
          </>
        ) : view !== "ho-so" ? (
          <TenantPortal view={view satisfies PrivateView} userId={userId} />
        ) : (
          <>
            <div className="student-page-title">
              <p className={styles.kicker}>CÀI ĐẶT TÀI KHOẢN</p>
              <h1>Hồ sơ của tôi</h1>
              <p>Cập nhật tên hiển thị hoặc lấy mã liên kết hợp đồng.</p>
            </div>
            <div className={styles.profileGrid}>
              <section
                id="ho-so"
                className="student-note student-anchor"
                aria-labelledby="student-profile-title"
              >
                <div className="student-note-title">
                  <UserRound size={22} aria-hidden="true" />
                  <h2 id="student-profile-title">Thông tin tài khoản</h2>
                </div>
                <p className="student-email">{email}</p>
                <p>Vai trò · Sinh viên</p>
                <StudentNameForm name={name ?? ""} />
              </section>
              <section className="student-note" aria-labelledby="student-access-title">
                <div className="student-note-title">
                  <FileText size={22} aria-hidden="true" />
                  <h2 id="student-access-title">Liên kết & phiên đăng nhập</h2>
                </div>
                <details className="tenant-link-code" open>
                  <summary>Mã liên kết người thuê</summary>
                  <p>
                    Chỉ gửi mã này cho chủ trọ hoặc quản trị để gắn hợp đồng vào đúng tài khoản.
                  </p>
                  <div className="copy-code-row">
                    <code>{userId}</code>
                    <CopyCodeButton text={userId} />
                  </div>
                </details>
                <form action={signOut}>
                  <Button variant="outline">Đăng xuất</Button>
                </form>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

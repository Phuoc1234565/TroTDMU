import Link from "next/link";
import { House, UserRound } from "lucide-react";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="TrọTDMU, trang chủ">
      <span className="brand-mark">
        <House size={23} strokeWidth={2.2} />
      </span>
      Trọ<span className="brand-accent">TDMU</span>
    </Link>
  );
}
export function Header() {
  return (
    <header>
      <div className="wrap top">
        <Brand />
        <nav aria-label="Điều hướng chính">
          <Link href="/phong-tro?trang-thai=con-trong">Phòng trống</Link>
          <Link href="/tai-khoan?muc=hop-dong">Hợp đồng</Link>
          <Link href="/tai-khoan?muc=dien-nuoc">Điện nước</Link>
          <Link href="/tai-khoan?muc=hoa-don">Hóa đơn</Link>
          <Link href="/tai-khoan" className="account-link">
            <UserRound size={16} />
            Tài khoản
          </Link>
        </nav>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="wrap">
      <Brand />
      <span>Dự án sinh viên độc lập với trường Đại học Thủ Dầu Một.</span>
    </footer>
  );
}

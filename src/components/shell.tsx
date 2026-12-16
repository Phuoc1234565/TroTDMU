import Link from "next/link";
import { House, UserRound } from "lucide-react";
import { TextSizeToggle } from "./text-size-toggle";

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
        <div className="top-actions">
          <nav aria-label="Điều hướng chính">
            <Link href="/phong-tro?trang-thai=con-trong">Phòng trống</Link>
            <Link href="/tai-khoan?muc=hop-dong">Hợp đồng</Link>
            <Link href="/tai-khoan?muc=dien-nuoc">Điện nước</Link>
            <Link href="/tai-khoan?muc=hoa-don">Hóa đơn</Link>
            <Link href="/tai-khoan" className="account-link">
              <UserRound size={16} aria-hidden="true" />
              Tài khoản
            </Link>
          </nav>
          <TextSizeToggle />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="wrap">
      <div className="footer-left">
        <Brand />
        <span className="footer-note">Dự án sinh viên độc lập với trường Đại học Thủ Dầu Một · Không nhận cọc hay thanh toán hộ.</span>
      </div>
      <div className="footer-links">
        <Link href="/phong-tro?trang-thai=con-trong">Tìm phòng</Link>
        <Link href="/tai-khoan?muc=chi-phi">Tính ngân sách</Link>
        <Link href="/tai-khoan">Tài khoản</Link>
      </div>
    </footer>
  );
}

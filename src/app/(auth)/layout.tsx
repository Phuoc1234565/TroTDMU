import Image from "next/image";
import { FileText, House, Receipt } from "lucide-react";
import "./auth.css";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <section className="auth-stage wrap">
      <div className="auth-shell">
        <aside className="auth-aside" aria-label="TrọTDMU giúp bạn làm gì">
          <span className="auth-brand"><House size={19} aria-hidden="true" /> TrọTDMU</span>
          <p className="auth-headline">Tìm chỗ ở.<br /><em>An tâm đi học.</em></p>
          <p className="auth-aside-copy">Từ lúc tìm phòng đến khi theo dõi hóa đơn mỗi tháng.</p>
          <ul className="auth-perks">
            <li><House size={18} aria-hidden="true" /> Lưu phòng bạn đang cân nhắc</li>
            <li><FileText size={18} aria-hidden="true" /> Xem hợp đồng đã liên kết</li>
            <li><Receipt size={18} aria-hidden="true" /> Đối chiếu tiền điện nước</li>
          </ul>
          <div className="auth-art" aria-hidden="true">
            <Image src="/room-illustration.svg" alt="" width={640} height={470} priority />
          </div>
        </aside>
        <div className="auth-main">{children}</div>
      </div>
    </section>
  );
}

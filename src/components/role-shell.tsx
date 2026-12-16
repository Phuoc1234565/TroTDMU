import Link from "next/link";
import { Building2, ClipboardCheck, FileText, Flag, House, PlusCircle, ShieldCheck, UserRound } from "lucide-react";

type RoleKind = "landlord" | "admin";

type NavItem = {
  key: string;
  href: string;
  label: string;
  icon: "list" | "create" | "rooms" | "account" | "moderate" | "reports" | "tenants";
};

const landlordNav: NavItem[] = [
  { key: "tin-cua-toi", href: "/chu-tro", label: "Tin phòng của tôi", icon: "list" },
  { key: "dang-tin", href: "/chu-tro/dang-tin", label: "Tạo tin phòng", icon: "create" },
  { key: "cong-khai", href: "/phong-tro?trang-thai=con-trong", label: "Xem trang tìm trọ", icon: "rooms" },
  { key: "tai-khoan", href: "/tai-khoan", label: "Tài khoản", icon: "account" },
];

const adminNav: NavItem[] = [
  { key: "duyet-tin", href: "/admin", label: "Duyệt tin phòng", icon: "moderate" },
  { key: "bao-cao", href: "/admin/bao-cao", label: "Báo cáo vi phạm", icon: "reports" },
  { key: "nguoi-thue", href: "/admin/nguoi-thue", label: "Hợp đồng & hóa đơn", icon: "tenants" },
  { key: "tai-khoan", href: "/tai-khoan", label: "Tài khoản", icon: "account" },
];

function NavIcon({ kind }: { kind: NavItem["icon"] }) {
  switch (kind) {
    case "list":
      return <Building2 size={18} aria-hidden="true" />;
    case "create":
      return <PlusCircle size={18} aria-hidden="true" />;
    case "rooms":
      return <House size={18} aria-hidden="true" />;
    case "moderate":
      return <ClipboardCheck size={18} aria-hidden="true" />;
    case "reports":
      return <Flag size={18} aria-hidden="true" />;
    case "tenants":
      return <FileText size={18} aria-hidden="true" />;
    case "account":
      return <UserRound size={18} aria-hidden="true" />;
  }
}

export function RoleShell({
  role,
  active,
  note,
  children,
}: {
  role: RoleKind;
  active: string;
  note?: string;
  children: React.ReactNode;
}) {
  const nav = role === "landlord" ? landlordNav : adminNav;
  const title = role === "landlord" ? "Góc chủ trọ" : "Góc quản trị";
  const badge = role === "landlord" ? "CT" : "QT";
  const label = role === "landlord" ? "Điều hướng góc chủ trọ" : "Điều hướng góc quản trị";

  return (
    <div className="role-shell">
      <aside className="role-rail">
        <div className="role-identity">
          <span className="role-avatar" aria-hidden="true">
            {role === "admin" ? <ShieldCheck size={19} /> : badge}
          </span>
          <div>
            <strong>{title}</strong>
            <small>TrọTDMU</small>
          </div>
        </div>
        <nav className="role-nav" aria-label={label}>
          {nav.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active === item.key ? "page" : undefined}
            >
              <NavIcon kind={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <p className="role-rail-note">
          <House size={16} aria-hidden="true" />
          <span>{note ?? (role === "landlord" ? "Cập nhật phòng trống định kỳ 30 ngày để sinh viên yên tâm." : "Kiểm duyệt minh bạch, bảo vệ quyền riêng tư người thuê.")}</span>
        </p>
      </aside>
      <div className="role-workspace">{children}</div>
    </div>
  );
}

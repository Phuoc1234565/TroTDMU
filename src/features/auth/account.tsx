import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { sessionClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { canEnter, type Area } from "./rules";
import { signOut } from "./actions";
import { StudentHome, type StudentView } from "@/features/student/home";

const titles = {
  "/tai-khoan": "Tài khoản của tôi",
  "/chu-tro": "Khu chủ trọ",
  "/admin": "Khu quản trị",
};

export async function Account({
  area,
  studentView = "phong",
}: {
  area: Area;
  studentView?: StudentView;
}) {
  const client = await sessionClient();
  const user = client && (await client.auth.getUser()).data.user;
  const next =
    area === "/tai-khoan" && studentView !== "phong" ? area + "?muc=" + studentView : area;
  if (!user || !client) redirect("/dang-nhap?next=" + encodeURIComponent(next));
  const { data: profile, error } = await client
    .from("profiles")
    .select("role,display_name")
    .eq("id", user.id)
    .single();
  if (error) throw new Error("Chưa đọc được hồ sơ.");
  if (!canEnter(profile.role, area))
    return (
      <div className="panel">
        <h1>Không có quyền</h1>
        <p>Tài khoản của bạn chưa được cấp quyền truy cập khu vực này.</p>
        <Link className="back" href="/tai-khoan">
          Về tài khoản
        </Link>
      </div>
    );
  if (area === "/tai-khoan" && profile.role === "student") {
    return (
      <StudentHome
        email={user.email}
        name={profile.display_name?.trim()}
        view={studentView}
        userId={user.id}
      />
    );
  }
  const label =
    profile.role === "admin"
      ? "Quản trị viên"
      : profile.role === "landlord"
        ? "Chủ trọ"
        : "Sinh viên";
  const initials =
    profile.display_name
      ?.trim()
      .split(/\s+/)
      .slice(-2)
      .map((part: string) => Array.from(part)[0])
      .join("")
      .toLocaleUpperCase("vi") || (profile.role === "admin" ? "QT" : "CT");

  return (
    <div className="panel account-card">
      <div className="account-card-head">
        <span className="account-avatar" aria-hidden="true">
          {initials}
        </span>
        <div>
          <p className="eyebrow">TÀI KHOẢN TRỌ TDMU</p>
          <h1>{titles[area]}</h1>
        </div>
      </div>

      <div>
        <p className="student-email">{user.email}</p>
        <p className="account-role-pill">
          <ShieldCheck size={14} aria-hidden="true" />
          Vai trò · {label}
        </p>
      </div>

      <p>
        {profile.role === "admin"
          ? "Bạn có quyền kiểm duyệt tin phòng, xử lý báo cáo và quản lý hợp đồng/hóa đơn người thuê."
          : "Bạn có thể đăng tin phòng trọ mới, cập nhật tình trạng phòng trống và quản lý số liên hệ."}
      </p>

      <div className="account-card-actions">
        {area === "/tai-khoan" && profile.role === "admin" && (
          <Link className="button button-primary" href="/admin">
            Mở khu quản trị <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
        {area === "/tai-khoan" && profile.role === "landlord" && (
          <Link className="button button-primary" href="/chu-tro">
            Mở khu chủ trọ <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
        <form action={signOut} style={{ margin: 0 }}>
          <Button variant="outline">Đăng xuất</Button>
        </form>
      </div>
    </div>
  );
}

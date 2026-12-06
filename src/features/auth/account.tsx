import Link from "next/link";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { canEnter, type Area } from "./rules";
import { signOut } from "./actions";
const titles = {
  "/tai-khoan": "Tài khoản của tôi",
  "/chu-tro": "Khu chủ trọ",
  "/admin": "Khu quản trị",
};
export async function Account({ area }: { area: Area }) {
  const client = await sessionClient();
  const user = client && (await client.auth.getUser()).data.user;
  if (!user || !client) redirect("/dang-nhap?next=" + encodeURIComponent(area));
  const { data: profile, error } = await client
    .from("profiles")
    .select("role")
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
  const label =
    profile.role === "admin"
      ? "Quản trị viên"
      : profile.role === "landlord"
        ? "Chủ trọ"
        : "Sinh viên";
  return (
    <div className="panel">
      <h1>{titles[area]}</h1>
      <p>{user.email}</p>
      <p>Vai trò · {label}</p>
      {area === "/tai-khoan" && profile.role === "admin" && (
        <Link className="back" href="/admin">
          Mở khu quản trị
        </Link>
      )}
      {area === "/tai-khoan" && profile.role === "landlord" && (
        <Link className="back" href="/chu-tro">
          Mở khu chủ trọ
        </Link>
      )}
      <form action={signOut}>
        <Button variant="outline">Đăng xuất</Button>
      </form>
    </div>
  );
}

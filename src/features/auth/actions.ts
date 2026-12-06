"use server";
import { redirect } from "next/navigation";
import { sessionClient } from "@/lib/supabase/server";
import {
  destination,
  loginFields,
  signupFields,
  type AuthState,
} from "./rules";

export async function authenticate(
  mode: "login" | "signup",
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const signup = mode === "signup";
  const fields = (signup ? signupFields : loginFields).safeParse({
    email: String(form.get("email") ?? "").trim(),
    password: form.get("password"),
  });
  if (!fields.success) return { error: fields.error.issues[0].message };
  const client = await sessionClient();
  if (!client)
    return { error: "Chưa kết nối dịch vụ tài khoản. Vui lòng thử lại sau." };
  const next = destination(form.get("next"));
  if (signup) {
    const origin = process.env.SITE_URL;
    if (!origin) return { error: "Chưa cấu hình địa chỉ xác nhận email." };
    const callback = new URL("/auth/callback", origin);
    const { data, error } = await client.auth.signUp({
      ...fields.data,
      options: { emailRedirectTo: callback.href },
    });
    if (error)
      return {
        error: "Chưa thể đăng ký. Kiểm tra thông tin hoặc thử lại sau.",
      };
    if (!data.session)
      return {
        message:
          "Kiểm tra hộp thư và mở liên kết xác nhận trên trình duyệt vừa đăng ký.",
      };
  } else {
    const { error } = await client.auth.signInWithPassword(fields.data);
    if (error)
      return {
        error:
          "Đăng nhập chưa thành công. Kiểm tra email, mật khẩu và trạng thái xác nhận email.",
      };
  }
  redirect(next);
}
export async function signOut() {
  const client = await sessionClient();
  if (client) {
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw new Error("Chưa thể đăng xuất. Vui lòng thử lại.");
  }
  redirect("/dang-nhap");
}

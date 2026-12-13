"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { sessionClient } from "@/lib/supabase/server";
import { confirmationSettings, resendSeconds } from "./email";
import {
  destination,
  loginFields,
  signupSubmission,
  type AuthState,
} from "./rules";

const waitCookie = "tro-confirm-wait";
const settings = () =>
  confirmationSettings(
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.TRO_HOSTED_TRIAL,
  );
const configError = {
  error: "Chưa cấu hình được email xác nhận. Vui lòng thử lại sau.",
};

async function waiting(email: string, config: NonNullable<ReturnType<typeof settings>>): Promise<AuthState> {
  const retryAt = Date.now() + resendSeconds * 1000;
  (await cookies()).set(waitCookie, String(retryAt), {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(config.callback).protocol === "https:",
    path: "/",
    maxAge: resendSeconds,
  });
  return { confirmation: { email, mailpit: config.mailpit, retryAt } };
}

export async function resendConfirmation(
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const email = loginFields.shape.email.safeParse(
    String(form.get("email") ?? "").trim(),
  );
  if (!email.success) return { error: "Nhập địa chỉ email hợp lệ." };
  const config = settings();
  if (!config) return configError;
  const now = Date.now();
  const deadline = Number((await cookies()).get(waitCookie)?.value);
  if (deadline > now && deadline <= now + resendSeconds * 1000) {
    return {
      confirmation: {
        email: email.data,
        mailpit: config.mailpit,
        retryAt: deadline,
      },
    };
  }
  const client = await sessionClient();
  if (!client) return configError;
  // Supabase also enforces the per-recipient interval across sessions and app instances.
  // Respond identically for pending, unknown, confirmed and throttled recipients.
  await client.auth.resend({
    type: "signup",
    email: email.data,
    options: { emailRedirectTo: config.callback },
  });
  return waiting(email.data, config);
}

export async function authenticate(
  mode: "login" | "signup",
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const signup = mode === "signup";
  const fields = (signup ? signupSubmission : loginFields).safeParse({
    email: String(form.get("email") ?? "").trim(),
    password: form.get("password"),
    confirmPassword: form.get("confirmPassword"),
  });
  if (!fields.success) return { error: fields.error.issues[0].message };
  const client = await sessionClient();
  if (!client)
    return { error: "Chưa kết nối dịch vụ tài khoản. Vui lòng thử lại sau." };
  const next = destination(form.get("next"));
  if (signup) {
    const config = settings();
    if (!config) return configError;
    const { data, error } = await client.auth.signUp({
      ...fields.data,
      options: { emailRedirectTo: config.callback },
    });
    if (error?.code === "weak_password")
      return { error: "Hãy chọn mật khẩu mạnh hơn rồi thử lại." };
    if (error || !data.session)
      return waiting(fields.data.email, config);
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

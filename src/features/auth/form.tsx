"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { authenticate } from "./actions";
import { ConfirmationForm } from "./confirmation";
import type { Area, AuthState } from "./rules";
export function AuthForm({
  mode,
  next,
  callbackError,
}: {
  mode: "signup" | "login";
  next: Area;
  callbackError?: boolean;
}) {
  const signup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    authenticate.bind(null, mode),
    {},
  );
  if (state.confirmation)
    return <ConfirmationForm initial={state.confirmation} />;
  return (
    <div className="panel">
      <Link href="/" className="back">
        ← Trang chủ
      </Link>
      <h1>{signup ? "Đăng ký" : "Đăng nhập"}</h1>
      <p>
        {signup
          ? "Tạo tài khoản sinh viên bằng địa chỉ email của bạn."
          : "Truy cập tài khoản TrọTDMU của bạn."}
      </p>
      {callbackError && (
        <p role="alert">
          Liên kết không hợp lệ, đã dùng hoặc đã hết hạn. Nếu đã xác nhận, hãy
          đăng nhập. Bạn cũng có thể yêu cầu thư mới và mở trên cùng trình
          duyệt.
        </p>
      )}
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
        />
        <label htmlFor="password">Mật khẩu</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={signup ? "new-password" : "current-password"}
          required
          minLength={signup ? 8 : 1}
          maxLength={signup ? 72 : 256}
          aria-describedby={signup ? "hint" : undefined}
        />
        {signup && <small id="hint">Ít nhất 8 ký tự.</small>}
        {state.error && <p role="alert">{state.error}</p>}
        <Button disabled={pending}>
          {pending ? "Đang xử lý…" : signup ? "Đăng ký" : "Đăng nhập"}
        </Button>
      </form>
      {!signup && (
        <p>
          <Link className="back" href="/xac-nhan-email">
            Gửi lại email xác nhận
          </Link>
        </p>
      )}
      <Link
        className="back"
        href={
          (signup ? "/dang-nhap" : "/dang-ky") +
          "?next=" +
          encodeURIComponent(next)
        }
      >
        {signup ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký"}
      </Link>
    </div>
  );
}

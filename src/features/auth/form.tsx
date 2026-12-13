"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authenticate } from "./actions";
import { ConfirmationForm } from "./confirmation";
import type { AuthState } from "./rules";

function PasswordField({ name, label, signup, hint }: {
  name: string; label: string; signup: boolean; hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return <>
    <label htmlFor={name}>{label}</label>
    <div className="auth-password">
      <input id={name} name={name} type={visible ? "text" : "password"}
        autoComplete={signup ? "new-password" : "current-password"} required
        minLength={signup ? 8 : 1} maxLength={signup ? 72 : 256} aria-describedby={hint}/>
      <button type="button" aria-pressed={visible}
        aria-label={(visible ? "Ẩn: " : "Hiện: ") + label}
        onClick={() => setVisible(value => !value)}>
        {visible ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}
      </button>
    </div>
  </>;
}

export function AuthForm({ mode, next, callbackError }: {
  mode: "signup" | "login"; next: string; callbackError?: boolean;
}) {
  const signup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    authenticate.bind(null, mode), {},
  );
  if (state.confirmation) return <ConfirmationForm initial={state.confirmation} />;
  return (
    <div className="panel">
      <Link href="/" className="back">← Trang chủ</Link>
      <p className="eyebrow">{signup ? "Bắt đầu với TrọTDMU" : "Tài khoản TrọTDMU"}</p>
      <h1>{signup ? "Đăng ký" : "Đăng nhập"}</h1>
      <p className="auth-lede">{signup
        ? "Tạo tài khoản sinh viên. Bạn sẽ xác nhận email trước khi sử dụng."
        : "Vào tài khoản để xem phòng đã lưu, hợp đồng và hóa đơn."}</p>
      {callbackError && <p role="alert">Liên kết đã dùng hoặc hết hạn. Nếu đã xác nhận, hãy đăng nhập. Bạn cũng có thể yêu cầu thư mới và mở trên cùng trình duyệt.</p>}
      <form action={action} aria-busy={pending}>
        <input type="hidden" name="next" value={next} />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          required maxLength={254} placeholder="tenban@example.com" />
        <PasswordField name="password" label="Mật khẩu" signup={signup} hint={signup ? "password-hint" : undefined}/>
        {signup && <>
          <small id="password-hint">Dùng từ 8 đến 72 ký tự.</small>
          <PasswordField name="confirmPassword" label="Nhập lại mật khẩu" signup />
        </>}
        {state.error && <p role="alert">{state.error}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Đang xử lý…" : signup ? "Đăng ký" : "Đăng nhập"}
          <ArrowRight size={17} aria-hidden="true"/>
        </Button>
      </form>
      {!signup && <p className="auth-help"><Link className="back" href="/xac-nhan-email">Gửi lại email xác nhận</Link></p>}
      <div className="auth-switch">
        <span>{signup ? "Đã có tài khoản?" : "Chưa có tài khoản?"}</span>
        <Link className="back" href={(signup ? "/dang-nhap" : "/dang-ky") + "?next=" + encodeURIComponent(next)}>
          {signup ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </div>
    </div>
  );
}

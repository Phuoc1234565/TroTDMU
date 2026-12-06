"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { resendConfirmation } from "./actions";
import type { AuthState, Confirmation } from "./rules";

export function ConfirmationForm({ initial }: { initial?: Confirmation }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    resendConfirmation,
    {},
  );
  const confirmation = state.confirmation ?? initial;
  const deadline = confirmation?.retryAt ?? 0;
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!deadline) return;
    const timeout = setTimeout(
      () => setElapsed(deadline),
      Math.max(0, deadline - Date.now()),
    );
    return () => clearTimeout(timeout);
  }, [deadline]);
  const waiting = deadline > elapsed;
  return (
    <div className="panel">
      <h1>{initial ? "Xác nhận đăng ký" : "Yêu cầu thư xác nhận"}</h1>
      {confirmation && (
        <div role="status">
          <p>
            Kiểm tra hộp thư đến và thư rác (Spam). Nếu địa chỉ này đang chờ xác
            nhận, hãy mở thư mới nhất trên trình duyệt vừa yêu cầu thư.
          </p>
          {confirmation.mailpit && (
            <p>
              Thư kiểm thử local nằm trong{" "}
              <a
                className="back"
                href={confirmation.mailpit}
                target="_blank"
                rel="noreferrer"
              >
                Mailpit
              </a>
              . Thư này không gửi tới Gmail.
            </p>
          )}
        </div>
      )}
      <form action={action}>
        <label htmlFor="confirmation-email">Email đăng ký</label>
        <input
          id="confirmation-email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          defaultValue={confirmation?.email}
        />
        {state.error && <p role="alert">{state.error}</p>}
        <Button disabled={pending || waiting}>
          {pending ? "Đang xử lý…" : "Gửi lại email xác nhận"}
        </Button>
        {waiting && (
          <small role="status">
            Vui lòng chờ tối đa 60 giây trước khi yêu cầu thư tiếp theo.
          </small>
        )}
      </form>
      <Link className="back" href="/dang-nhap">
        Về đăng nhập
      </Link>
    </div>
  );
}

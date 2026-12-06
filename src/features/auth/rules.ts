import { z } from "zod";
export const areas = ["/tai-khoan", "/chu-tro", "/admin"] as const;
export type Area = (typeof areas)[number];
export function destination(value: unknown): Area {
  return areas.find((area) => area === value) ?? "/tai-khoan";
}
export function canEnter(role: unknown, area: Area) {
  if (!["student", "landlord", "admin"].some((known) => known === role))
    return false;
  return (
    area === "/tai-khoan" ||
    (area === "/chu-tro" && role === "landlord") ||
    (area === "/admin" && role === "admin")
  );
}
export const loginFields = z.object({
  email: z.email("Nhập địa chỉ email hợp lệ.").trim().max(254),
  password: z.string().min(1, "Nhập mật khẩu.").max(256),
});
export const signupFields = loginFields.extend({
  password: z
    .string()
    .min(8, "Mật khẩu cần ít nhất 8 ký tự.")
    .max(72, "Dùng tối đa 72 ký tự."),
});
export type Confirmation = { email: string; retryAt: number; mailpit?: string };
export type AuthState = { error?: string; confirmation?: Confirmation };

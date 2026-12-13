import { z } from "zod";
export const areas = ["/tai-khoan", "/chu-tro", "/admin"] as const;
export type Area = (typeof areas)[number];
const tenantDestinations = ["hop-dong", "dien-nuoc", "hoa-don", "chi-phi", "ho-so"].map((view) => `/tai-khoan?muc=${view}`);
export function destination(value: unknown): string {
  if (value === "/da-luu") return value;
  if (typeof value === "string" && value.length<=150 && /^\/phong-tro\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return value;
  return [...areas, ...tenantDestinations].find((area) => area === value) ?? "/tai-khoan";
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
export const signupSubmission = signupFields
  .extend({ confirmPassword: z.string().min(1, "Nhập lại mật khẩu.").max(72) })
  .refine(value => value.password === value.confirmPassword, {
    path: ["confirmPassword"], message: "Hai mật khẩu không khớp.",
  })
  .transform(({email, password}) => ({email, password}));
export type Confirmation = { email: string; retryAt: number; mailpit?: string };
export type AuthState = { error?: string; confirmation?: Confirmation };

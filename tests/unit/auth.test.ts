import { expect, it } from "vitest";
import {
  canEnter,
  destination,
  loginFields,
  signupFields,
  signupSubmission,
  type Area,
} from "../../src/features/auth/rules";
it.each([
  "https://elsewhere.invalid",
  "//elsewhere.invalid",
  "/admin?x=1",
  "/%2fexample",
  undefined,
])("redirect an toàn %s", (input) => {
  expect(destination(input)).toBe("/tai-khoan");
});
it.each(["/chu-tro", "/admin", "/tai-khoan"])("giữ đích hợp lệ %s", (path) =>
  expect(destination(path)).toBe(path),
);
it.each([
  ["student", "/admin", false],
  ["landlord", "/admin", false],
  ["admin", "/admin", true],
  ["landlord", "/chu-tro", true],
  ["student", "/chu-tro", false],
  ["student", "/tai-khoan", true],
  ["unknown", "/tai-khoan", false],
] as const)("%s truy cập %s = %s", (role, page: Area, allowed) =>
  expect(canEnter(role, page)).toBe(allowed),
);
it("đăng ký chỉ lấy email và mật khẩu", () =>
  expect(
    signupFields.parse({
      email: "student@example.test",
      password: "12345678",
      role: "admin",
    }),
  ).not.toHaveProperty("role"));
it("từ chối mật khẩu đăng ký ngắn", () =>
  expect(
    signupFields.safeParse({ email: "student@example.test", password: "123" })
      .success,
  ).toBe(false));
it("từ chối email sai", () =>
  expect(
    loginFields.safeParse({ email: "sai", password: "12345678" }).success,
  ).toBe(false));

it("đăng ký chỉ chuyển email và mật khẩu khi nhập lại đúng", () => {
  const base = { email: "student@example.test", password: "password-123" };
  const invalid = signupSubmission.safeParse({...base, confirmPassword: "khac-123"});
  expect(invalid.success).toBe(false);
  expect(signupSubmission.parse({...base, confirmPassword: base.password})).toEqual(base);
});

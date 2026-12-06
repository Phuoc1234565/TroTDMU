import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { parseEnv } from "node:util";
type Identity = { email: string; password: string };
function fixture() {
  const ref = process.env.TRO_TEST_PROJECT_REF || "trotdmu-gd1";
  const data = JSON.parse(
    readFileSync(`.local/fixture-${ref}.json`, "utf8"),
  ) as { url: string; accounts: Record<string, Identity> };
  const app = parseEnv(readFileSync(".env.local", "utf8"));
  expect(app.NEXT_PUBLIC_SUPABASE_URL).toBe(data.url);
  return data;
}
async function fillAccount(page: Page, account: Identity) {
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(account.password);
}
for (const width of [390, 1280]) {
  test(`trang chủ ở ${width}px và CTA danh sách`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "quanh TDMU",
    );
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("link", { name: "Xem phòng trọ" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Chưa có tin phòng trong bản giới thiệu",
      }),
    ).toBeVisible();
  });
}
test("khách truy cập admin phải đăng nhập", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fadmin/i);
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
});
test("student đăng nhập, reload, bị chặn admin, đăng xuất", async ({
  page,
}) => {
  await page.goto("/admin");
  await fillAccount(page, fixture().accounts.student);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(
    page.getByRole("heading", { name: "Không có quyền" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Về tài khoản" }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/tai-khoan");
  await expect(page.getByText("Vai trò · Sinh viên")).toBeVisible();
  const response = await page.reload();
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByText("Vai trò · Sinh viên")).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/dang-nhap");
  await page.goto("/tai-khoan");
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
});
for (const [role, path, title] of [
  ["landlordA", "/chu-tro", "Khu chủ trọ"],
  ["admin", "/admin", "Khu quản trị"],
]) {
  test(`fixture ${role} truy cập đúng khu vực`, async ({ page }) => {
    await page.goto(path);
    await fillAccount(page, fixture().accounts[role]);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });
}
test("đăng ký và xác nhận email qua hộp thư local", async ({
  page,
  request,
}) => {
  const db = fixture();
  test.skip(db.url !== "http://127.0.0.1:54321", "Ca này dùng Mailpit local.");
  const email = `gd1-signup-${randomUUID()}@example.test`;
  await page.goto("/dang-ky");
  await fillAccount(page, { email, password: randomUUID() });
  await page.getByRole("button", { name: "Đăng ký" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Kiểm tra hộp thư" }),
  ).toBeVisible();
  const inbox = "http://127.0.0.1:54324/api/v1";
  let messageId = "";
  await expect
    .poll(async () => {
      const response = await request.get(inbox + "/search", {
        params: { query: "to:" + email },
      });
      const mail = (await response.json()).messages?.[0];
      messageId = mail?.ID ?? "";
      return messageId;
    })
    .not.toBe("");
  const message = await (
    await request.get(inbox + "/message/" + messageId)
  ).json();
  const href = String(message.HTML)
    .match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/i)?.[1]
    ?.replaceAll("&amp;", "&");
  if (!href || new URL(href).origin !== db.url)
    throw new Error("Thiếu liên kết xác nhận local.");
  await page.goto(href);
  await expect(page).toHaveURL("http://127.0.0.1:3000/tai-khoan");
  await expect(page.getByText("Vai trò · Sinh viên")).toBeVisible();
});

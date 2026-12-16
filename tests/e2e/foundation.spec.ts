import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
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
      "Một chỗ ở cho",
    );
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("link", { name: "Xem phòng trọ" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Phòng còn trống", level: 1,
      }),
    ).toBeVisible();
    await page.getByLabel("Tiền thuê tối đa (₫/tháng)").fill("0");
    await page.getByLabel("Sắp xếp").selectOption("gia-tang");
    await page.getByRole("button", { name: "Áp dụng" }).click();
    await expect(page.getByRole("heading", {name:"Không có phòng khớp bộ lọc"})).toBeVisible();
    await page.locator("form").filter({ has: page.getByLabel("Sắp xếp") }).getByRole("link", { name: "Bỏ lọc", exact: true }).click();
    await expect(page.getByLabel("Tiền thuê tối đa (₫/tháng)")).toBeEmpty();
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
  await expect(page.getByRole("heading", { name: /Tìm chỗ ở/ })).toBeVisible();
  const response = await page.reload();
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByRole("heading", { name: /Tìm chỗ ở/ })).toBeVisible();
  await page.getByRole("link", { name: "Hồ sơ", exact: true }).click();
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
async function signup(page: Page, account: Identity) {
  await page.goto("/dang-ky");
  await fillAccount(page, account);
  await page.getByLabel("Nhập lại mật khẩu", {exact:true}).fill(account.password);
  await page.getByRole("button", { name: "Đăng ký" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Kiểm tra hộp thư" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Mailpit" })).toHaveAttribute(
    "href",
    "http://127.0.0.1:54324",
  );
}

async function confirmationMail(
  request: APIRequestContext,
  email: string,
  previousId?: string,
) {
  const inbox = "http://127.0.0.1:54324/api/v1";
  let messageId = "";
  await expect
    .poll(async () => {
      const response = await request.get(inbox + "/search", {
        params: { query: "to:" + email },
      });
      const mail = (await response.json()).messages?.find(
        (m: { ID: string }) => m.ID !== previousId,
      );
      messageId = mail?.ID ?? "";
      return messageId;
    })
    .not.toBe("");
  const message = await (
    await request.get(inbox + "/message/" + messageId)
  ).json();
  expect(message.Subject).toBe("Xác nhận tài khoản TrọTDMU");
  expect(String(message.HTML).includes(">Xác nhận tài khoản</a>")).toBe(true);
  const href = String(message.HTML)
    .match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/i)?.[1]
    ?.replaceAll("&amp;", "&");
  if (!href || new URL(href).origin !== "http://127.0.0.1:54321")
    throw new Error("Thiếu liên kết xác nhận local.");
  return { href, id: messageId };
}

test("đăng ký và xác nhận email qua hộp thư local", async ({
  page,
  request,
}) => {
  test.skip(
    fixture().url !== "http://127.0.0.1:54321",
    "Ca này dùng Mailpit local.",
  );
  const account = {
    email: `gd1-signup-${randomUUID()}@example.test`,
    password: randomUUID(),
  };
  await signup(page, account);
  const { href } = await confirmationMail(request, account.email);
  await page.goto("/dang-nhap");
  await fillAccount(page, account);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Đăng nhập chưa thành công",
  );
  await page.goto(href);
  await expect(page).toHaveURL("http://127.0.0.1:3000/tai-khoan");
  await expect(page.getByRole("heading", { name: /Tìm chỗ ở/ })).toBeVisible();
  await page.getByRole("link", { name: "Hồ sơ", exact: true }).click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await page.goto(href);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Liên kết đã dùng hoặc hết hạn.",
  );
  await fillAccount(page, account);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: /Tìm chỗ ở/ })).toBeVisible();
});

test("gửi lại sau giới hạn máy chủ, mở thư mới nhất qua Mailpit", async ({
  page,
  request,
}) => {
  test.setTimeout(150000);
  test.skip(
    fixture().url !== "http://127.0.0.1:54321",
    "Ca này dùng Mailpit local.",
  );
  const account = {
    email: `gd1-resend-${randomUUID()}@example.test`,
    password: randomUUID(),
  };
  await signup(page, account);
  const first = await confirmationMail(request, account.email);
  const resend = page.getByRole("button", { name: "Gửi lại email xác nhận" });
  await expect(resend).toBeDisabled();
  // Exercise the Auth server's limit without relying on the UI timer or the app cookie.
  const config = parseEnv(readFileSync(".env.local", "utf8"));
  const key = config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("Thiếu publishable key local.");
  const repeated = await request.post("http://127.0.0.1:54321/auth/v1/resend", {
    headers: { apikey: key },
    data: { type: "signup", email: account.email },
  });
  expect(repeated.status()).toBe(429);
  await expect(resend).toBeEnabled({ timeout: 75000 });
  await resend.click();
  const second = await confirmationMail(request, account.email, first.id);
  await page.goto(second.href);
  await expect(page.getByRole("heading", { name: /Tìm chỗ ở/ })).toBeVisible();
});

test("gửi lại có cùng phản hồi cho email đã xác nhận và email chưa đăng ký", async ({ browser }) => {
  const db = fixture();
  test.skip(db.url !== "http://127.0.0.1:54321", "Chỉ dùng danh tính local.");
  const responses: string[] = [];
  for (const email of [db.accounts.student.email, `unknown-${randomUUID()}@example.test`]) {
    const page = await browser.newPage();
    try {
      await page.goto("http://127.0.0.1:3000/xac-nhan-email");
      await page.getByLabel("Email đăng ký").fill(email);
      await page.getByRole("button", { name: "Gửi lại email xác nhận" }).click();
      const message = page.getByRole("status").filter({ hasText: "Kiểm tra hộp thư" });
      await expect(message).toBeVisible();
      responses.push(await message.innerText());
    } finally {
      await page.close();
    }
  }
  expect(responses[0]).toBe(responses[1]);
});

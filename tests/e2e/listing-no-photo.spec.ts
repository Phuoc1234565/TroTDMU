import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

test("đăng, duyệt, công khai chi phí và thu hồi trang tin", async ({ browser, request, baseURL }) => {
  test.setTimeout(180000);
  test.skip(Boolean(process.env.TRO_TEST_PROJECT_REF), "Chỉ dùng với fixture local.");
  const { accounts } = JSON.parse(readFileSync(".local/fixture-trotdmu-gd1.json", "utf8"));
  const site = baseURL ?? "http://127.0.0.1:3000";
  const owner = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const moderator = await browser.newPage();
  async function login(page: Page, role: string, path: string, title: string) {
    await page.goto(site + path);
    await page.getByLabel("Email", { exact: true }).fill(accounts[role].email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(accounts[role].password);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 45000 });
  }
  const title = "Tin mẫu GĐ2 " + randomUUID().slice(0, 8);
  try {
    await login(owner, "landlordA", "/chu-tro", "Khu chủ trọ");
    await owner.getByRole("link", { name: "Đăng tin mới" }).click();
    for (const [label,value] of [
      ["Tiêu đề",title],["Mô tả","Phòng minh họa, không cho thuê thật."],["Khu vực","Khu vực minh họa"],
      ["Vĩ độ gần đúng","10.99"],["Kinh độ gần đúng","106.66"],["Tiền thuê / tháng","2000000"],["Tiền cọc","1000000"]
    ]) await owner.getByLabel(label,{exact:true}).fill(value);
    await owner.getByLabel("Cơ sở",{exact:true}).selectOption({ index: 1 });
    await owner.getByLabel("Đây là tin mẫu, không phải phòng thật").check();
    expect(await owner.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await owner.getByRole("button",{name:"Lưu và gửi duyệt"}).click();
    await expect(owner.getByText("Tin đang chờ quản trị viên duyệt.", { exact: false })).toBeVisible({ timeout: 45000 });
    expect(await (await request.get("/phong-tro")).text()).not.toContain(title);
    await login(moderator,"admin","/admin","Khu quản trị");
    const row = moderator.locator("article").filter({has:moderator.getByRole("heading",{name:title,exact:true})});
    await row.getByRole("button",{name:"Duyệt tin",exact:true}).click();
    await expect(row.getByRole("button",{name:"Ẩn tin",exact:true})).toBeVisible();
    await owner.reload();
    const my = owner.locator("article").filter({has:owner.getByRole("heading",{name:title,exact:true})});
    const url = await my.getByRole("link",{name:"Xem tin công khai"}).getAttribute("href");
    if (!url) throw new Error("Thiếu đường dẫn tin công khai");
    const published = await request.get(url);
    expect(published.status()).toBe(200);
    expect(await published.text()).toContain("Tiền chuẩn bị khi vào");
    await row.getByLabel("Lý do nội bộ").fill("Kết thúc ca thử.");
    await row.getByRole("button",{name:"Ẩn tin",exact:true}).click();
    await expect(row.getByText("Đã ẩn",{exact:true})).toBeVisible();
    expect(await (await request.get(url)).text()).not.toContain(title);
  } finally { await owner.close(); await moderator.close(); }
});

import { expect, test } from "@playwright/test";

test("bản demo không xuất hiện trong sitemap hay cho lập chỉ mục", async ({ page, request }) => {
  test.skip(process.env.TRO_ENABLE_INDEXING === "true", "Ca này dành cho bản demo mặc định.");
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \/\s/);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("<loc>");
  for (const path of ["/", "/phong-tro?q=gac", "/dang-nhap", "/phong-tro/tin-khong-co"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
});

for (const width of [320, 390, 1280]) {
  test(`giao diện công khai ở ${width}px không tràn ngang và dùng được bộ lọc`, async ({ page }) => {
    await page.setViewportSize({width, height: 900});
    for (const path of ["/", "/phong-tro", "/dang-nhap", "/dang-ky"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", {level: 1})).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    }
    await page.goto("/phong-tro");
    await page.getByLabel("Từ khóa").fill("phong co gac");
    await page.getByRole("button", {name: "Áp dụng"}).click();
    await expect(page).toHaveURL(/q=phong\+co\+gac/);
    await expect(page.getByLabel("Từ khóa")).toHaveValue("phong co gac");
  });
}

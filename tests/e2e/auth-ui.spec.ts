import { expect, test } from "@playwright/test";

test("đăng ký trên điện thoại có xác nhận mật khẩu và báo lỗi ngay trong form", async ({page}) => {
  await page.setViewportSize({width: 390, height: 850});
  await page.goto("/dang-nhap?next=%2Fda-luu");
  await page.getByRole("link", {name: "Đăng ký", exact: true}).click();
  await expect(page).toHaveURL(/\/dang-ky\?next=%2Fda-luu/i);
  await page.getByLabel("Email", {exact: true}).fill("ui-check@example.test");
  const password = page.getByLabel("Mật khẩu", {exact: true});
  await password.fill("thu-mat-khau");
  await page.getByRole("button", {name: "Hiện: Mật khẩu", exact: true}).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", {name: "Ẩn: Mật khẩu", exact: true}).click();
  await expect(password).toHaveAttribute("type", "password");
  await page.getByLabel("Nhập lại mật khẩu", {exact: true}).fill("mat-khau-khac");
  await page.getByRole("button", {name: "Đăng ký", exact: true}).click();
  await expect(page.getByRole("alert").filter({hasText: "Hai mật khẩu không khớp."})).toBeVisible();
  await expect(page).toHaveURL(/\/dang-ky\?/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});

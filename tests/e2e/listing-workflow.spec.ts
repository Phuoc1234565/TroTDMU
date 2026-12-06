import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

test("chủ trọ đăng ảnh → admin duyệt → khách xem → sửa hoặc ẩn thu hồi ảnh", async ({ browser, request }) => {
  test.setTimeout(150000);
  test.skip(Boolean(process.env.TRO_TEST_PROJECT_REF), "Chỉ chạy với project local cô lập.");
  const fixture = JSON.parse(readFileSync(".local/fixture-trotdmu-gd1.json", "utf8"));
  const pages = await Promise.all([browser.newPage({ viewport: { width: 390, height: 844 } }), browser.newPage(), browser.newPage()]);
  const [owner, moderator, anotherOwner] = pages;
  const login = async (p: Page, account: string, route: string) => {
    await p.goto("http://127.0.0.1:3000" + route);
    await p.getByLabel("Email", { exact: true }).fill(fixture.accounts[account].email);
    await p.getByLabel("Mật khẩu", { exact: true }).fill(fixture.accounts[account].password);
    await p.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(p.getByRole("heading", { name: account === "admin" ? "Khu quản trị" : "Khu chủ trọ" })).toBeVisible();
  };
  const title = "Phòng mẫu GĐ2 " + randomUUID().slice(0,8);
  const coordinateExif = { IFD3: { GPSLatitudeRef: "N", GPSLatitude: "10/1 59/1 00/1", GPSLongitudeRef: "E", GPSLongitude: "106/1 39/1 00/1" } };
  const jpg = await sharp({create:{width:96,height:48,channels:3,background:"#81a274"}})
    .jpeg().withMetadata({ orientation: 6 }).withExifMerge(coordinateExif).toBuffer();
  expect((await sharp(jpg).metadata()).exif?.length).toBeGreaterThan(0);
  try {
    await login(owner, "landlordA", "/chu-tro");
    await owner.getByRole("link", { name: "Đăng tin mới" }).click();
    const inputs: [string,string][] = [
      ["Tiêu đề",title],["Mô tả","Phòng thử nghiệm, không phải phòng đang cho thuê."],
      ["Khu vực","Khu vực minh họa"],["Vĩ độ gần đúng","10.99"],["Kinh độ gần đúng","106.66"],
      ["Tiền thuê / tháng","2000000"],["Tiền cọc","1000000"],["Phí định kỳ / tháng","0"],
    ];
    for (const [label,value] of inputs) await owner.getByLabel(label,{exact:true}).fill(value);
    await owner.getByLabel("Cơ sở",{exact:true}).selectOption({ index: 1 });
    await owner.getByLabel("Đây là tin mẫu, không phải phòng thật").check();
    await owner.getByLabel("Chọn ảnh phòng").setInputFiles({ name:"room.jpg",mimeType:"image/jpeg",buffer:jpg });
    await owner.getByRole("button",{name:"Lưu và gửi duyệt"}).click();
    await expect(owner.getByRole("status")).toContainText("Tin đang chờ");
    expect(await owner.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const own = owner.locator("article").filter({has:owner.getByRole("heading",{name:title,exact:true})});
    await expect(own.getByText("Chờ duyệt")).toBeVisible();
    const edit = await own.getByRole("link",{name:"Sửa tin"}).getAttribute("href");
    const img = await own.getByRole("img").getAttribute("src");
    if (!img || !edit) throw new Error("Thiếu URL ảnh hoặc sửa tin");
    const slug = img.split("/")[2];
    const publicUrl = "/phong-tro/" + slug;
    const pending = await request.get(img);
    expect(pending.status()).toBe(404);
    expect(pending.headers()["cache-control"]).toContain("no-store");
    const pendingDetail = await request.get(publicUrl);
    expect(await pendingDetail.text()).not.toContain(title);
    await login(anotherOwner,"landlordB","/chu-tro");
    expect((await anotherOwner.goto("http://127.0.0.1:3000"+edit))?.status()).toBe(404);
    expect((await anotherOwner.request.get("http://127.0.0.1:3000"+img)).status()).toBe(404);

    await login(moderator,"admin","/admin");
    const review = moderator.locator("article").filter({has:moderator.getByRole("heading",{name:title,exact:true})});
    await expect(review.getByRole("img")).toBeVisible();
    await review.getByRole("button",{name:"Duyệt tin",exact:true}).click();
    await expect(moderator.getByRole("status")).toContainText("Đã lưu quyết định");
    const published = await request.get(publicUrl);
    expect(published.status()).toBe(200);
    const html = await published.text();
    for (const value of [title,"Dữ liệu mẫu","Tiền chuẩn bị khi vào","Chưa gồm điện, nước"]) expect(html).toContain(value);
    const result = await request.get(img);
    expect(result.status()).toBe(200);
    expect(result.headers()["cache-control"]).toContain("no-store");
    const photo = await sharp(await result.body()).metadata();
    expect([photo.format,photo.width,photo.height,photo.exif]).toEqual(["webp",48,96,undefined]);

    await owner.reload();
    await own.getByLabel("Tình trạng của " + title).selectOption("rented");
    await own.getByRole("button",{name:"Cập nhật tình trạng"}).click();
    await expect(own.getByRole("status")).toContainText("Đã cập nhật");
    expect(await (await request.get(publicUrl)).text()).toContain("Đã thuê");
    expect((await request.get(img)).status()).toBe(200);
    await own.getByRole("link",{name:"Sửa tin"}).click();
    await owner.getByLabel("Mô tả").fill("Cập nhật nội dung phòng thử, cần kiểm duyệt lại.");
    await owner.getByRole("button",{name:"Lưu và gửi duyệt"}).click();
    await expect(own.getByText("Chờ duyệt")).toBeVisible();
    expect((await request.get(img)).status()).toBe(404);
    expect(await (await request.get(publicUrl)).text()).not.toContain(title);
    await moderator.reload();
    await review.getByRole("button",{name:"Duyệt tin",exact:true}).click();
    await expect(review.getByRole("button",{name:"Ẩn tin",exact:true})).toBeVisible();
    await review.getByRole("button",{name:"Ẩn tin",exact:true}).click();
    await expect(review.getByRole("alert")).toContainText("Nhập lý do");
    await review.getByLabel("Lý do nội bộ").fill("Kết thúc bài thử, lý do chỉ admin thấy.");
    await review.getByRole("button",{name:"Ẩn tin",exact:true}).click();
    await expect(review.getByText("Đã ẩn",{exact:true})).toBeVisible();
    expect((await request.get(img)).status()).toBe(404);
    expect(await (await request.get(publicUrl)).text()).not.toContain(title);
  } finally { await Promise.all(pages.map((p) => p.close())); }
});

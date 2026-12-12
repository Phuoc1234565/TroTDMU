import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

test("GĐ3: khách tìm không dấu, bộ lọc giữ URL, sơ đồ và ảnh chuyển được", async ({ page }) => {
  test.skip(Boolean(process.env.TRO_TEST_PROJECT_REF), "Dùng dữ liệu mẫu local.");
  const tag = randomUUID().slice(0,7);
  const fixture = JSON.parse(readFileSync(".local/fixture-trotdmu-gd1.json","utf8"));
  const env = process.loadEnvFile;
  try { env(".env.local"); } catch {}
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (endpoint !== "http://127.0.0.1:54321" || !key) throw new Error("Chỉ thử trên Supabase loopback.");
  const connect = async (role: "landlordA" | "admin") => {
    const cli = createClient(endpoint,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {error} = await cli.auth.signInWithPassword(fixture.accounts[role]);
    if(error) throw error;
    return cli;
  };
  const owner = await connect("landlordA"), admin = await connect("admin");
  const campus = await owner.from("campuses").select("id,latitude,longitude").eq("code","GD1-TEST").single();
  if (!campus.data || campus.error) throw campus.error ?? new Error("Thiếu cơ sở mẫu.");
  const title = "Phòng Đẹp GĐ3 " + tag;
  const photos = [randomUUID(),randomUUID()];
  const slug = "gd3-e2e-" + tag;
  const room = await owner.from("listings").insert({ title, slug, campus_id:campus.data.id, description:"Tin mẫu có gác để thử tìm kiếm", rent_vnd:1800000,
    approx_lat:campus.data.latitude, approx_lng:campus.data.longitude, area:"Khu Phú Lợi", is_demo:true, amenities:["wifi","parking"], photo_ids:photos }).select("id").single();
  if (!room.data || room.error) throw room.error ?? new Error("Thiếu tin mẫu.");
  const id = room.data.id;
  const decide = async (decision: "approved"|"hidden") => {
    const {error} = await admin.rpc("moderate_listing",{target_id:id,decision,note:decision==="hidden"?"Kết thúc kiểm thử":null});
    if(error) throw error;
  };
  let approved = false;
  try {
    await page.setViewportSize({width:390,height:844});
    const query = "/phong-tro?q=" + encodeURIComponent("phong dep " + tag) + "&gia-toi-da=2000000&tien-nghi=wifi&ban-kinh=3";
    await page.goto(query);
    await expect(page.getByRole("heading",{name:"Không có phòng khớp bộ lọc"})).toBeVisible();
    await decide("approved"); approved = true;
    await page.reload();
    const card = page.getByRole("article").filter({hasText:title});
    await expect(card).toBeVisible();
    await expect(card.getByText("Wi-Fi")).toBeVisible();
    await expect(card.getByText(/theo đường chim bay/)).toBeVisible();
    await page.getByRole("link",{name:"Bản đồ xấp xỉ",exact:true}).click();
    await expect(page.getByRole("heading",{name:"Sơ đồ vị trí xấp xỉ"})).toBeVisible();
    expect(new URL(page.url()).searchParams.getAll("tien-nghi")).toEqual(["wifi"]);
    await page.reload();
    await expect(card).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    // Gallery UX alone uses synthetic HTTP responses; this does not validate Storage.
    await page.route(/\/anh-phong\//, route => route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="green"/></svg>'}));
    await card.getByRole("link",{name:"Xem phòng: " + title}).click();
    await expect(page.getByRole("heading",{name:"Chi phí phòng"})).toBeVisible();
    await page.getByRole("button",{name:"Ảnh tiếp"}).click();
    await expect(page.getByText("Ảnh 2 / 2")).toBeVisible();
    await expect(page.getByRole("img",{name:"Ảnh phòng 2: "+title})).toBeVisible();
    await page.getByRole("button",{name:"Ảnh tiếp"}).press("ArrowLeft");
    await expect(page.getByText("Ảnh 1 / 2")).toBeVisible();
    await page.getByRole("link",{name:/Danh sách phòng trọ/}).click();
    await expect(page.getByRole("heading",{name:"Sơ đồ vị trí xấp xỉ"})).toBeVisible();
    await decide("hidden"); approved = false;
    await page.reload();
    await expect(page.getByRole("heading",{name:"Không có phòng khớp bộ lọc"})).toBeVisible();
  } finally { if(approved) await decide("hidden"); }
});

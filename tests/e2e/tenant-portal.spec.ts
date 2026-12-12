import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

type Identity = { email: string; password: string };
async function login(page: Page, account: Identity) {
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

test("chủ trọ ghi hợp đồng, điện nước và hóa đơn; chỉ người thuê tương ứng xem được", async ({ browser }) => {
  test.setTimeout(145000);
  test.skip(Boolean(process.env.TRO_TEST_PROJECT_REF), "Chỉ thử trên PostgreSQL local.");
  const fixture = JSON.parse(readFileSync(".local/fixture-trotdmu-gd1.json", "utf8")) as { url: string; accounts: Record<string, Identity> };
  const app = parseEnv(readFileSync(".env.local", "utf8"));
  expect(fixture.url).toBe("http://127.0.0.1:54321");
  expect(app.NEXT_PUBLIC_SUPABASE_URL).toBe(fixture.url);
  const config = parseEnv(execFileSync(process.execPath, [resolve("node_modules/supabase/dist/supabase.js"), "status", "-o", "env"], { encoding: "utf8", stdio: ["ignore","pipe","ignore"] }));
  if (!config.DB_URL || !app.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) throw new Error("Missing local fixture configuration.");
  expect(new URL(config.DB_URL).host).toBe("127.0.0.1:54322");
  const sql = postgres(config.DB_URL, { max: 1 });
  const code = "KT-" + randomUUID().slice(0, 8);
  const room = "Phòng thử " + code;
  try {
    const [tenant] = await sql`select id from auth.users where email = ${fixture.accounts.student.email}`;
    expect(tenant?.id).toBeTruthy();
    const admin = await browser.newPage();
    await admin.goto("/admin");
    await login(admin, fixture.accounts.admin);
    await admin.getByRole("link",{name:/Quản lý hợp đồng và hóa đơn/}).click();
    await admin.getByLabel("Mã liên kết người thuê").fill(tenant.id);
    await admin.getByLabel("Mã hợp đồng").fill(code);
    await admin.getByLabel("Tên phòng").fill(room);
    await admin.getByLabel("Bắt đầu thuê").fill("2026-12-01");
    await admin.getByLabel("Tiền thuê (₫)", {exact:true}).fill("2000000");
    await admin.getByLabel("Tiền cọc (₫)").fill("1000000");
    await admin.getByRole("button",{name:"Lưu hợp đồng"}).click();
    await expect(admin.getByText("Đã lưu.", { exact: true })).toBeVisible();
    const [{ id }] = await sql`select id from public.tenancies where contract_code = ${code}`;
    const tenancy = admin.getByRole("combobox", { name: "Hợp đồng", exact: true });
    await expect(tenancy.locator("option").filter({hasText:room})).toHaveCount(1);
    await tenancy.selectOption(id, {timeout:15000});
    await admin.getByLabel(/Kỳ hóa đơn/).fill("2026-12");
    await admin.getByLabel("Hạn thu").fill("2026-12-25");
    for (const [label, val] of [
      ["Tiền phòng (₫)","2000000"],["Phí khác (₫)","30000"],["Điện đầu kỳ (kWh)","100"],["Điện cuối kỳ (kWh)","120"],["Đơn giá điện (₫/kWh)","3500"],
      ["Nước đầu kỳ (m³)","10"],["Nước cuối kỳ (m³)","15"],["Đơn giá nước (₫/m³)","10000"],
    ]) await admin.getByLabel(label, {exact:true}).fill(val);
    await admin.getByRole("button",{name:"Lưu hóa đơn"}).click();
    const bill = admin.getByRole("article").filter({hasText: room});
    await expect(bill.getByRole("heading")).toContainText(/2[.\u00a0]150[.\u00a0]000/);
    await bill.getByLabel("Ngày chủ trọ đã thu").fill("2026-12-20");
    await bill.getByRole("button",{name:"Ghi nhận đã thu"}).click();
    await expect(bill.getByText(/Đã thu ngày/)).toBeVisible();

    const tenantPage = await browser.newPage({viewport:{width:390,height:844}});
    await tenantPage.goto("/tai-khoan?muc=hoa-don");
    await login(tenantPage, fixture.accounts.student);
    await expect(tenantPage).toHaveURL(/muc=hoa-don$/);
    const card = tenantPage.getByRole("article").filter({hasText: room});
    await expect(card.getByText("Đã thu",{exact:true})).toBeVisible();
    await expect(card.getByText(/2[.\u00a0]150[.\u00a0]000/)).toBeVisible();
    expect(await tenantPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expect(tenantPage.getByText("0 hóa đơn chưa thu")).toBeVisible();
    await tenantPage.evaluate(() => { window.print = () => { document.body.dataset.printRequested = "true"; }; });
    await tenantPage.getByRole("button",{name:"In bảng hóa đơn"}).click();
    await expect(tenantPage.locator("body")).toHaveAttribute("data-print-requested", "true");
    const nav=tenantPage.getByRole("navigation", {name:"Điều hướng góc sinh viên"});
    await tenantPage.emulateMedia({ media: "print" });
    await expect(nav).toBeHidden();
    await expect(card.getByRole("heading")).toBeVisible();
    await tenantPage.emulateMedia({ media: "screen" });
    await nav.getByRole("link",{name:"Điện nước"}).click();
    await expect(card.getByText("100 → 120 kWh")).toBeVisible();
    await nav.getByRole("link",{name:"Hợp đồng"}).click();
    await expect(card.getByText(code,{exact:false})).toBeVisible();
    const outsider = createClient(fixture.url, app.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {auth:{persistSession:false,autoRefreshToken:false}});
    expect((await outsider.from("tenancies").select("id").eq("id",id)).error?.code).toBe("42501");
    expect((await outsider.auth.signInWithPassword(fixture.accounts.landlordA)).error).toBeNull();
    expect((await outsider.from("tenancies").select("id").eq("id",id)).data).toEqual([]);
    expect((await outsider.from("tenant_invoices").select("id").eq("tenancy_id",id)).data).toEqual([]);
    expect((await outsider.from("tenant_invoices").insert({
      tenancy_id:id,period:"2027-01-01",due_on:"2027-01-25",rent:1,other_fees:0,
      electricity_start:0,electricity_end:0,electricity_rate:0,water_start:0,water_end:0,water_rate:0,
    })).error?.code).toBe("42501");
  } finally {
    await sql.begin(async (tx) => {
      await tx`delete from public.tenant_invoices where tenancy_id in (select id from public.tenancies where contract_code = ${code})`;
      await tx`delete from public.tenancies where contract_code = ${code}`;
    }).finally(() => sql.end());
  }
});

import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

test("GĐ4: lưu phòng riêng, báo cáo tới quản trị, không lộ số liên hệ trước khi bấm", async ({ browser, baseURL }) => {
  test.setTimeout(120000);
  test.skip(Boolean(process.env.TRO_TEST_PROJECT_REF), "Dùng dữ liệu mẫu local.");
  const { accounts } = JSON.parse(readFileSync(".local/fixture-trotdmu-gd1.json","utf8"));
  const conf=parseEnv(readFileSync(".env.local","utf8"));
  const api=conf.NEXT_PUBLIC_SUPABASE_URL,key=conf.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(api!=="http://127.0.0.1:54321" || !key) throw new Error("Sai mục tiêu kiểm thử local.");
  const client=async (role:string) => {
    const c=createClient(api,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const r=await c.auth.signInWithPassword(accounts[role]);
    if(r.error) throw r.error;
    return c;
  };
  const [owner,admin]=await Promise.all([client("landlordA"),client("admin")]);
  const campus=await owner.from("campuses").select("id").eq("code","GD1-TEST").single();
  if(campus.error) throw campus.error;
  const tag=randomUUID().slice(0,8),slug="gd4-e2e-"+tag,title="Phòng thử GĐ4 "+tag,phone="+84000000000";
  const row=await owner.from("listings").insert({campus_id:campus.data.id,slug,title,description:"Chỉ là fixture local không phải phòng thật.",rent_vnd:1800000,area:"Khu thử",approx_lat:10.99,approx_lng:106.66}).select("id").single();
  if(row.error) throw row.error;
  const id=row.data.id;
  const contact=await owner.rpc("set_room_contact",{room:id,new_phone:phone});
  expect(contact.data).toBe(true);
  const publish=await admin.rpc("moderate_listing",{target_id:id,decision:"approved",note:null});
  if(publish.error) throw publish.error;
  const make=()=>browser.newPage({baseURL,viewport:{width:390,height:850}});
  const [student,mod,landlord]=await Promise.all([make(),make(),make()]);
  const login=async (p:Page,role:string,next:string)=> {
    await p.goto("/dang-nhap?next="+encodeURIComponent(next));
    await p.getByLabel("Email",{exact:true}).fill(accounts[role].email);
    await p.getByLabel("Mật khẩu",{exact:true}).fill(accounts[role].password);
    await p.getByRole("button",{name:"Đăng nhập"}).click();
  };
  try {
    const detail="/phong-tro/"+slug;
    const publicRes=await student.request.get(detail);
    expect(publicRes.ok()).toBe(true);
    expect(await publicRes.text()).not.toContain(phone);
    await login(student,"student",detail);
    await expect(student.getByRole("heading",{name:title})).toBeVisible();
    await expect(student.getByText(phone)).toHaveCount(0);
    await student.getByRole("button",{name:"Xem số liên hệ"}).click();
    await expect(student.getByRole("link",{name:phone})).toBeVisible();
    await student.getByRole("button",{name:"Lưu phòng",exact:true}).click();
    await expect(student.getByRole("button",{name:"Bỏ lưu phòng",exact:true})).toBeVisible();
    await student.getByRole("link",{name:/Xem phòng đã lưu/}).click();
    await expect(student.getByRole("heading",{name:title})).toBeVisible();
    await student.getByRole("link",{name:"Xem phòng: "+title}).click();
    await student.getByText("Báo cáo tin",{exact:true}).click();
    await student.getByLabel("Ghi chú").fill("Báo cáo mẫu "+tag);
    await student.getByRole("button",{name:"Gửi báo cáo"}).click();
    await expect(student.getByText(/Đã gửi quản trị/)).toBeVisible();
    await student.goto("/tai-khoan");
    await student.getByRole("link",{name:/Phòng đã lưu/}).click();
    await expect(student.getByRole("heading",{name:title})).toBeVisible();
    await student.goto("/admin/bao-cao");
    await expect(student.getByRole("heading",{name:"Báo cáo tin",exact:true})).toHaveCount(0);
    await login(mod,"admin","/admin");
    await mod.getByRole("link",{name:/Xử lý báo cáo tin/}).click();
    const article=mod.getByRole("article").filter({hasText:title});
    await expect(article.getByText("Báo cáo mẫu "+tag)).toBeVisible();
    await article.getByRole("button",{name:"Đánh dấu đã xử lý"}).click();
    await expect(article.getByText(/^Đã xử lý ·/)).toBeVisible();
    await mod.reload();
    await expect(article.getByText(/^Đã xử lý ·/)).toBeVisible();
    await student.goto(detail);
    await expect(student.getByRole("heading",{name:title})).toBeVisible();
    await student.getByRole("button",{name:"Bỏ lưu phòng"}).click();
    await expect(student.getByRole("button",{name:"Lưu phòng",exact:true})).toBeVisible();

    const expired = await owner.from("listings").update({
      confirmed_at: new Date(Date.now()-2*86400000).toISOString(),
      expires_at: new Date(Date.now()-86400000).toISOString(),
    }).eq("id",id).select("review_status").single();
    expect(expired.error).toBeNull();
    expect(expired.data?.review_status).toBe("approved");
    const unavailable = await owner.from("public_listings").select("id").eq("id",id).maybeSingle();
    expect(unavailable.error).toBeNull();
    expect(unavailable.data).toBeNull();
    await student.goto(detail);
    await expect(student.getByRole("heading",{name:"404",exact:true})).toBeVisible();
    await expect(student.getByRole("heading",{name:title})).toHaveCount(0);
    await login(landlord,"landlordA","/chu-tro");
    const house = landlord.getByRole("article").filter({hasText:title});
    await expect(house.getByText(/Tin hết hạn hiển thị/)).toBeVisible();
    await house.getByRole("button",{name:"Cập nhật tình trạng"}).click();
    await expect(house.getByText(/Đã cập nhật tình trạng và ngày xác nhận/)).toBeVisible();
    await expect(house.getByRole("link",{name:"Xem tin công khai"})).toBeVisible();
    await student.goto(detail);
    await expect(student.getByRole("heading",{name:title})).toBeVisible();
  } finally {
    await owner.rpc("set_room_contact",{room:id,new_phone:null});
    await admin.rpc("moderate_listing",{target_id:id,decision:"hidden",note:"Kết thúc fixture GĐ4"});
    await Promise.all([student.close(),mod.close(),landlord.close()]);
  }
});
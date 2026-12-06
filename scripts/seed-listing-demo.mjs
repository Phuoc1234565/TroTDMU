import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { target } from "./test-target.mjs";
import { api, value, login, readFixture } from "./fixture.mjs";

const db = target();
if (!db.local) throw new Error("Chỉ tạo dữ liệu demo trên Supabase local.");
const { tag, accounts } = readFixture(db.id);
const slug = `gd2-demo-${tag}`;
const owner = await login(db, accounts.landlordA);
const admin = await login(db, accounts.admin);
const existing = value(await owner.from("listings").select("id").eq("slug", slug).maybeSingle());
if (existing) {
  console.log("Tin mẫu đã có: /phong-tro/" + slug);
} else {
  const campus = value(await owner.from("campuses").select("id").eq("code","GD1-TEST").single());
  const row = value(await owner.from("listings").insert({
    campus_id: campus.id, slug, title:"Phòng mẫu có gác · gần cơ sở thử nghiệm",
    description:"Ảnh minh họa do dự án tạo. Phòng và giá chỉ để minh họa cách xem chi phí, không dùng để đặt cọc hay liên hệ thuê.",
    rent_vnd:1850000, deposit_vnd:1000000, recurring_vnd:50000, one_time_vnd:0,
    electricity_unit_vnd:3500, water_unit_vnd:null, area:"Khu vực minh họa",
    approx_lat:10.99, approx_lng:106.66, is_demo:true,
  }).select("id").single());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="580" viewBox="0 0 900 580"><rect width="900" height="580" fill="#dce5cd"/><path d="M0 440L900 365V580H0z" fill="#b8ac85"/><rect x="530" y="65" width="270" height="255" rx="9" fill="#7b8b6e"/><rect x="542" y="77" width="246" height="231" fill="#eff2d6"/><path d="M665 77v230M542 192h246" stroke="#7b8b6e" stroke-width="9"/><path d="M580 316L458 498H696L763 320" fill="#f8ebc1" opacity=".8"/><rect x="105" y="170" width="341" height="235" rx="14" fill="#596e51"/><rect x="117" y="188" width="315" height="75" rx="8" fill="#d9d7ae"/><rect x="117" y="281" width="315" height="111" rx="9" fill="#aebe96"/><path d="M395 183l65 237m-51-190l47 0m-35 45h48m-36 45h47m-37 44h46" stroke="#52644a" stroke-width="8"/><rect x="580" y="353" width="175" height="22" fill="#75694c"/><path d="M596 375v64m140-64v64" stroke="#75694c" stroke-width="8"/><rect x="28" y="26" width="239" height="47" rx="20" fill="#365b41"/><text x="50" y="57" fill="white" font-size="22" font-family="sans-serif">MINH HỌA · DEMO</text></svg>`;
  const photo = randomUUID();
  const webp = await sharp(Buffer.from(svg)).webp().toBuffer();
  value(await api(db.url,db.secret).storage.from("listing-photos").upload(`${row.id}/${photo}.webp`,webp,{contentType:"image/webp"}));
  value(await owner.from("listings").update({photo_ids:[photo]}).eq("id",row.id));
  value(await admin.rpc("moderate_listing",{target_id:row.id,decision:"approved",note:null}));
  console.log("Đã tạo tin mẫu: /phong-tro/" + slug);
}

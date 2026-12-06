import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { target } from "./test-target.mjs";
import {
  api,
  value,
  login,
  exampleListing,
  fixturePath,
  readFixture,
} from "./fixture.mjs";
const db = target();
const sql = postgres(db.dbUrl, { max: 1, ssl: db.local ? false : "require" });
const admin = api(db.url, db.secret);
const roles = {
  student: "student",
  landlordA: "landlord",
  landlordB: "landlord",
  admin: "admin",
};
try {
  mkdirSync(".local", { recursive: true });
  if (!existsSync(fixturePath(db.id))) {
    const tag = randomBytes(6).toString("hex");
    const accounts = Object.fromEntries(
      Object.keys(roles).map((name) => [
        name,
        {
          email: `gd1-${tag}-${name.toLowerCase()}@example.test`,
          password: randomBytes(24).toString("base64url"),
        },
      ]),
    );
    writeFileSync(
      fixturePath(db.id),
      JSON.stringify({ tag, url: db.url, accounts }, null, 2),
      { flag: "wx", mode: 0o600 },
    );
  }
  const { tag, accounts, url } = readFixture(db.id);
  if (url !== db.url) throw new Error("Fixture thuộc môi trường khác.");
  for (const [name, account] of Object.entries(accounts)) {
    const [existing] =
      await sql`select id, raw_app_meta_data from auth.users where email = ${account.email}`;
    if (existing && existing.raw_app_meta_data?.tro_fixture !== tag)
      throw new Error("Email đã thuộc tài khoản khác.");
    const id =
      existing?.id ??
      value(
        await admin.auth.admin.createUser({
          ...account,
          email_confirm: true,
          app_metadata: { tro_fixture: tag },
          user_metadata: { role: "admin" },
        }),
      ).user.id;
    if (roles[name] !== "student")
      await sql`update public.profiles set role = ${roles[name]} where id = ${id}`;
  }
  const [campus] =
    await sql`insert into public.campuses(code,name,latitude,longitude)
    values ('GD1-TEST','Cơ sở thử nghiệm (tọa độ giả lập)',10.99000,106.66000)
    on conflict (code) do update set code = excluded.code returning id`;
  const moderator = await login(db, accounts.admin);
  for (const [name, state] of [
    ["landlordA", "approved"],
    ["landlordA", "pending"],
    ["landlordB", "rejected"],
  ]) {
    const slug = `gd1-${tag}-${state}`;
    const owner = await login(db, accounts[name]);
    let row = value(
      await owner
        .from("listings")
        .select("id,review_status")
        .eq("slug", slug)
        .maybeSingle(),
    );
    if (!row)
      row = value(
        await owner
          .from("listings")
          .insert({ ...exampleListing(campus.id, slug), is_demo: true })
          .select("id,review_status")
          .single(),
      );
    if (row.review_status === "pending" && state !== "pending")
      value(
        await moderator.rpc("moderate_listing", {
          target_id: row.id,
          decision: state,
          note: state === "rejected" ? "Lý do nội bộ thử nghiệm" : null,
        }),
      );
  }
  console.log("Fixture sẵn sàng: một cơ sở mẫu, bốn tài khoản và ba tin thử.");
} finally {
  await sql.end();
}

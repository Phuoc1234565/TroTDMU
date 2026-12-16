import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { target } from "../../scripts/test-target.mjs";
import {
  api,
  value,
  login,
  exampleListing,
  readFixture,
} from "../../scripts/fixture.mjs";

let db, sql, fixture, anon, student, a, b, admin, campus, studentId;
const run = "probe-" + randomUUID();
const fields = "id,owner_id,review_status,title";
const listings = (client) => client.from("listings");
const visible = async (id, client = anon) =>
  value(await client.from("public_listings").select("*").eq("id", id));
const moderate = (id, decision, note = null, client = admin) =>
  client.rpc("moderate_listing", { target_id: id, decision, note });
const denied = (result) =>
  assert.equal(
    result.error?.code,
    "42501",
    "DB phải từ chối bằng insufficient_privilege/RLS",
  );
async function create(owner, suffix, extras = {}) {
  return value(
    await listings(owner)
      .insert({ ...exampleListing(campus, run + "-" + suffix), ...extras })
      .select(fields)
      .single(),
  );
}

before(async () => {
  db = target();
  fixture = readFixture(db.id);
  anon = api(db.url, db.key);
  [student, a, b, admin] = await Promise.all(
    ["student", "landlordA", "landlordB", "admin"].map((role) =>
      login(db, fixture.accounts[role]),
    ),
  );
  studentId = value(await student.auth.getUser()).user.id;
  campus = value(
    await anon.from("campuses").select("id").eq("code", "GD1-TEST").single(),
  ).id;
  sql = postgres(db.dbUrl, { max: 1, ssl: db.local ? false : "require" });
});
after(async () => {
  if (!sql) return;
  try {
    await sql.begin(async (tx) => {
      await tx`delete from public.moderation_events where listing_id in (select id from public.listings where slug like ${run + "-%"})`;
      await tx`delete from public.listings where slug like ${run + "-%"}`;
    });
  } finally {
    await sql.end();
  }
});

test("anon chỉ đọc projection công khai, không đọc bảng quản lý, hồ sơ hay nhật ký", async () => {
  const item = await create(a, "projection", { amenities: ["wifi", "private-bath"] });
  assert.deepEqual(await visible(item.id), []);
  value(await moderate(item.id, "approved"));
  const [row] = await visible(item.id);
  assert.deepEqual(
    Object.keys(row).sort(),
    "id campus_id slug title description rent_vnd area approx_lat approx_lng availability confirmed_at expires_at deposit_vnd recurring_vnd one_time_vnd electricity_unit_vnd water_unit_vnd is_demo photo_ids amenities"
      .split(" ")
      .sort(),
  );
  assert.equal(row.title, item.title);
  assert.deepEqual(row.amenities, ["wifi", "private-bath"]);
  for (const table of ["profiles", "listings", "moderation_events"])
    denied(await anon.from(table).select("id"));
  assert.ok((await anon.from("public_listings").select("owner_id")).error);
});
test("profile tự đồng bộ thành student dù metadata ghi admin", async () => {
  const user = value(await student.auth.getUser()).user;
  assert.equal(user.user_metadata.role, "admin");
  assert.deepEqual(value(await student.from("profiles").select("id,role")), [
    { id: user.id, role: "student" },
  ]);
});
test("student chỉ sửa tên mình, bị chặn đổi vai trò và đăng tin", async () => {
  const profile = student.from("profiles");
  const previous = value(
    await profile.select("display_name").eq("id", studentId).single(),
  ).display_name;
  try {
    assert.equal(
      value(
        await profile
          .update({ display_name: "Sinh viên mẫu" })
          .eq("id", studentId)
          .select("display_name")
          .single(),
      ).display_name,
      "Sinh viên mẫu",
    );
    denied(await profile.update({ role: "admin" }).eq("id", studentId));
    const other = value(await a.auth.getUser()).user.id;
    assert.deepEqual(
      value(
        await profile
          .update({ display_name: "Sai chủ" })
          .eq("id", other)
          .select("id"),
      ),
      [],
    );
    denied(
      await listings(student).insert(exampleListing(campus, run + "-student")),
    );
  } finally {
    value(await profile.update({ display_name: previous }).eq("id", studentId));
  }
});
test("tin tạo qua API nhận owner từ session và bắt đầu ở pending", async () => {
  const item = await create(a, "pending");
  assert.equal(item.review_status, "pending");
  assert.equal(item.owner_id, value(await a.auth.getUser()).user.id);
  assert.deepEqual(await visible(item.id), []);
  denied(
    await listings(a).insert({
      ...exampleListing(campus, run + "-spoof"),
      review_status: "approved",
    }),
  );
  denied(
    await listings(a).insert({
      ...exampleListing(campus, run + "-foreign"),
      owner_id: value(await b.auth.getUser()).user.id,
    }),
  );
});
test("chủ trọ sửa tin mình, không đọc/sửa tin quản lý B hoặc đổi chủ, tự duyệt", async () => {
  const own = await create(a, "owner");
  const other = await create(b, "other");
  assert.equal(
    value(
      await listings(a)
        .update({ title: "Tin thử đã sửa" })
        .eq("id", own.id)
        .select("title")
        .single(),
    ).title,
    "Tin thử đã sửa",
  );
  assert.deepEqual(
    value(await listings(a).select("id").eq("id", other.id)),
    [],
  );
  assert.deepEqual(
    value(
      await listings(a)
        .update({ title: "Sai chủ" })
        .eq("id", other.id)
        .select("id"),
    ),
    [],
  );
  denied(
    await listings(a).update({ owner_id: other.owner_id }).eq("id", own.id),
  );
  denied(
    await listings(a).update({ review_status: "approved" }).eq("id", own.id),
  );
  denied(await moderate(own.id, "approved", null, a));
});
test("admin duyệt có log, chủ tin sửa thì mọi phiên mất nội dung công khai", async () => {
  const row = await create(a, "review");
  value(await moderate(row.id, "approved", "Ghi chú riêng"));
  for (const client of [anon, student, b])
    assert.equal((await visible(row.id, client)).length, 1);
  const events = (client) =>
    client
      .from("moderation_events")
      .select("previous_status,new_status,reason")
      .eq("listing_id", row.id);
  assert.deepEqual(value(await events(admin)), [
    {
      previous_status: "pending",
      new_status: "approved",
      reason: "Ghi chú riêng",
    },
  ]);
  assert.deepEqual(value(await events(a)), []);
  assert.deepEqual(value(await events(student)), []);
  assert.equal(
    value(
      await listings(a)
        .update({ rent_vnd: 2100000 })
        .eq("id", row.id)
        .select("review_status")
        .single(),
    ).review_status,
    "pending",
  );
  for (const client of [anon, student, a, admin])
    assert.deepEqual(await visible(row.id, client), []);
});
test("duyệt và ghi log nguyên tử khi log vi phạm ràng buộc", async () => {
  const row = await create(a, "atomic");
  assert.equal(
    (await moderate(row.id, "approved", "a".repeat(1001))).error?.code,
    "23514",
  );
  assert.equal(
    value(
      await listings(admin).select("review_status").eq("id", row.id).single(),
    ).review_status,
    "pending",
  );
  assert.deepEqual(
    value(
      await admin
        .from("moderation_events")
        .select("id")
        .eq("listing_id", row.id),
    ),
    [],
  );
});
test("ẩn và từ chối cần lý do, không công khai tin ẩn, từ chối hoặc hết hạn", async () => {
  const row = await create(a, "hidden");
  assert.equal(
    (await moderate(row.id, "hidden", "Sai chuyển trạng thái")).error?.code,
    "23514",
  );
  value(await moderate(row.id, "approved"));
  assert.equal((await moderate(row.id, "hidden", " ")).error?.code, "23514");
  value(await moderate(row.id, "hidden", "Tin mẫu bị ẩn"));
  const rejected = await create(b, "reject");
  assert.equal((await moderate(rejected.id, "rejected")).error?.code, "23514");
  value(await moderate(rejected.id, "rejected", "Tin mẫu bị từ chối"));
  const expired = await create(a, "expired", {
    confirmed_at: "2020-01-01T00:00:00Z",
    expires_at: "2020-02-01T00:00:00Z",
  });
  value(await moderate(expired.id, "approved"));
  for (const id of [row.id, rejected.id, expired.id])
    assert.deepEqual(await visible(id), []);
});
test("DB kiểm tra tọa độ và giá", async () => {
  for (const extra of [
    { approx_lat: 91 },
    { approx_lng: -181 },
    { rent_vnd: -1 },
  ]) {
    const result = await listings(a).insert({
      ...exampleListing(campus, run + "-invalid"),
      ...extra,
    });
    assert.equal(result.error?.code, "23514");
  }
});


test("GD2 validates costs and puts reviewed cost changes back in queue", async () => {
  const row = await create(a, "cost-review", { deposit_vnd: 800000, recurring_vnd: 0 });
  value(await moderate(row.id, "approved"));
  assert.equal((await visible(row.id))[0].recurring_vnd, 0);
  assert.equal((await visible(row.id))[0].deposit_vnd, 800000);
  assert.equal((await listings(a).update({ deposit_vnd: -1 }).eq("id", row.id)).error?.code, "23514");
  value(await listings(a).update({ availability: "rented" }).eq("id", row.id));
  assert.equal((await visible(row.id))[0].availability, "rented");
  value(await listings(a).update({ deposit_vnd: 900000 }).eq("id", row.id));
  assert.deepEqual(await visible(row.id), []);
});

test("GD2 never issues a raw Storage link to public or session roles", async () => {
  const store = api(db.url, db.secret).storage.from("listing-photos");
  const object = run + "/fixture.webp";
  const bytes = await (await import("sharp")).default({create:{width:2,height:2,channels:3,background:"#ffffff"}}).webp().toBuffer();
  value(await store.upload(object, bytes, { contentType:"image/webp" }));
  try {
    value(await store.download(object));
    for (const client of [anon, student, a, b, admin]) {
      const bucket = client.storage.from("listing-photos");
      assert.ok((await bucket.download(object)).error);
      assert.ok((await bucket.createSignedUrl(object,60)).error);
    }
  } finally {
    value(await store.remove([object]));
  }
});

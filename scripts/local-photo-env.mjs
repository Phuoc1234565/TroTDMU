import { appendFileSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { target } from "./test-target.mjs";

const db = target();
const path = ".env.local";
const saved = parseEnv(readFileSync(path, "utf8"));
if (!db.local || saved.NEXT_PUBLIC_SUPABASE_URL !== db.url ||
  saved.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY !== db.key || !db.secret) {
  throw new Error("Chỉ dùng script này với .env.local của stack TroTDMU trên loopback.");
}
if (saved.TRO_STORAGE_SERVER_KEY && saved.TRO_STORAGE_SERVER_KEY !== db.secret) {
  throw new Error("Khóa Storage local đã có giá trị khác; chưa thay đổi file.");
}
if (!saved.TRO_STORAGE_SERVER_KEY) {
  appendFileSync(path, "\nTRO_STORAGE_SERVER_KEY=" + db.secret + "\n", "utf8");
}
console.log("Đã cấu hình Storage cho TroTDMU local.");

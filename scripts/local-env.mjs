import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { target } from "./test-target.mjs";
const db = target();
if (!db.local) throw new Error("Lệnh này chỉ dành cho local.");
if (
  existsSync(".env.local") &&
  readFileSync(".env.local", "utf8").trim() !==
    readFileSync(".env.example", "utf8").trim()
)
  throw new Error(".env.local đã có cấu hình. Giữ nguyên file hiện tại.");
writeFileSync(
  ".env.local",
  `NEXT_PUBLIC_SUPABASE_URL=${db.url}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${db.key}\nSITE_URL=http://127.0.0.1:3000\n`,
  { mode: 0o600 },
);
console.log("Đã ghi cấu hình ứng dụng local.");

import { cpSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";

// Snapshot only application sources. The normal .env.local, dev cache and fixtures stay separate.
const env = parseEnv(readFileSync(".env.hosted.local", "utf8"));
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!key?.startsWith("sb_publishable_")) {
  throw new Error("Cần publishable key của TroTDMU trong .env.hosted.local.");
}
mkdirSync(".local", { recursive: true });
const dir = mkdtempSync(".local/hosted-trial-");
for (const file of ["src", "next.config.ts", "postcss.config.mjs", "package.json", "tsconfig.json"]) {
  cpSync(file, join(dir, file), { recursive: true });
}
const result = spawnSync(process.execPath, [
  "node_modules/next/dist/bin/next", "dev", dir, "--webpack", "--hostname", "127.0.0.1", "--port", "3001",
], {
  stdio: "inherit",
  env: { ...process.env, TRO_HOSTED_TRIAL: "1", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
    NEXT_PUBLIC_SUPABASE_URL: "https://xqvitfezdqsaaqgfyzmz.supabase.co", SITE_URL: "http://127.0.0.1:3001" },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

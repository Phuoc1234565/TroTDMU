import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
export function cli(args, capture = false) {
  return execFileSync(
    process.execPath,
    [require.resolve("supabase/dist/supabase.js"), ...args],
    {
      encoding: "utf8",
      stdio: capture ? ["ignore", "pipe", "ignore"] : "inherit",
    },
  );
}

export function target() {
  const remote = process.env.TRO_TEST_PROJECT_REF;
  if (remote) {
    const dbUrl = process.env.TRO_TEST_DATABASE_URL;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const linked = readFileSync("supabase/.temp/project-ref", "utf8").trim();
    if (
      !/^[a-z0-9]{20}$/.test(remote) ||
      linked !== remote ||
      url !== `https://${remote}.supabase.co` ||
      !dbUrl
    )
      throw new Error(
        "Project ref của dev/test phải trùng với CLI, API và database.",
      );
    const db = new URL(dbUrl);
    const direct = db.hostname === `db.${remote}.supabase.co`;
    const pool =
      db.hostname.endsWith(".pooler.supabase.com") &&
      db.username === `postgres.${remote}` &&
      db.port === "5432";
    if (
      (!direct && !pool) ||
      !["postgres:", "postgresql:"].includes(db.protocol) ||
      db.pathname !== "/postgres"
    )
      throw new Error("Database URL không thuộc project test đã khai báo.");
    return {
      id: remote,
      url,
      dbUrl,
      key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      secret: process.env.TRO_TEST_SECRET_KEY,
      local: false,
    };
  }
  const local = parseEnv(cli(["status", "-o", "env"], true));
  const url = local.API_URL;
  if (
    url !== "http://127.0.0.1:54321" ||
    new URL(local.DB_URL).host !== "127.0.0.1:54322"
  )
    throw new Error("Cần stack trotdmu-gd1 trên loopback.");
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== url
  )
    throw new Error("API của ứng dụng khác stack local.");
  return {
    id: "trotdmu-gd1",
    url,
    dbUrl: local.DB_URL,
    key: local.PUBLISHABLE_KEY || local.ANON_KEY,
    secret: local.SECRET_KEY || local.SERVICE_ROLE_KEY,
    local: true,
  };
}

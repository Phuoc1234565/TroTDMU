import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
export const fixturePath = (id) => `.local/fixture-${id}.json`;
export const readFixture = (id) =>
  JSON.parse(readFileSync(fixturePath(id), "utf8"));
export const api = (url, key) =>
  createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
export function value(result) {
  if (result.error)
    throw new Error(
      `Supabase: ${result.error.code ?? result.error.status} ${result.error.message}`,
    );
  return result.data;
}
export async function login(db, account) {
  const client = api(db.url, db.key);
  value(await client.auth.signInWithPassword(account));
  return client;
}
export function exampleListing(campus, slug) {
  return {
    campus_id: campus,
    slug,
    title: "Phòng mẫu GĐ1",
    description: "Dữ liệu thử nghiệm, không cho thuê.",
    rent_vnd: 1800000,
    area: "Khu vực giả lập",
    approx_lat: 10.99,
    approx_lng: 106.66,
  };
}

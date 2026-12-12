import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicConfig } from "@/lib/supabase/config";
import { sessionClient } from "@/lib/supabase/server";
import type { CostFields } from "./costs";
import type { Amenity } from "@/features/search/filters";

const noStore: typeof fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });
const publicFields = "id,campus_id,slug,title,description,rent_vnd,area,approx_lat,approx_lng,availability,confirmed_at,expires_at,deposit_vnd,recurring_vnd,one_time_vnd,electricity_unit_vnd,water_unit_vnd,is_demo,photo_ids,amenities";
export const managedFields = publicFields + ",owner_id,review_status";
export type Listing = CostFields & {
  id: string; campus_id: string; slug: string; title: string; description: string; area: string;
  approx_lat: number; approx_lng: number; availability: "available" | "rented";
  confirmed_at: string; expires_at: string; is_demo: boolean; photo_ids: string[]; amenities: Amenity[];
};
export type ManagedListing = Listing & {
  owner_id: string;
  review_status: "pending" | "approved" | "rejected" | "hidden";
};
export function guestClient() {
  const c = publicConfig();
  return c ? createClient(c.url, c.key, { global: { fetch: noStore }, auth: { persistSession: false, autoRefreshToken: false } }) : null;
}
export function photoBucket() {
  const c = publicConfig();
  const key = process.env.TRO_STORAGE_SERVER_KEY;
  if (!c || !key) return null;
  return createClient(c.url, key, { global: { fetch: noStore }, auth: { persistSession: false, autoRefreshToken: false } }).storage.from("listing-photos");
}
export async function currentRole() {
  const client = await sessionClient();
  const user = client && (await client.auth.getUser()).data.user;
  if (!client || !user) return null;
  const { data } = await client.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data ? { client, user, role: data.role as "student" | "landlord" | "admin" } : null;
}
export async function visibleListings() {
  const client = guestClient();
  if (!client) return null;
  const res = await client.from("public_listings").select(publicFields).order("confirmed_at", { ascending: false }).limit(48);
  return res.error ? null : res.data as unknown as Listing[];
}
export async function visibleListing(slug: string) {
  const client = guestClient();
  if (!client) return null;
  const res = await client.from("public_listings").select(publicFields).eq("slug", slug).maybeSingle();
  return res.error ? null : res.data as unknown as Listing | null;
}
export async function campusOptions() {
  const client = guestClient();
  const result = await client?.from("campuses").select("id,name,latitude,longitude").order("name");
  return (result?.data ?? []) as { id: string; name: string; latitude: number; longitude: number }[];
}
export const photoPath = (listingId: string, photoId: string) => `${listingId}/${photoId}.webp`;
export const photoUrl = (slug: string, photoId: string) => `/anh-phong/${slug}/${photoId}`;

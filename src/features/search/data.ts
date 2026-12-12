import "server-only";
import { guestClient, type Listing } from "@/features/listings/data";
import { pageSize, type Filters } from "./filters";

export type SearchItem = Listing & { distance_m: number };
export async function searchRooms(f: Filters) {
  const client = guestClient();
  if (!client) return null;
  const { data, error } = await client.rpc("room_search", {
    terms_text: f.q, area_text: f.area, campus: f.campus, vacant_only: f.onlyVacant,
    rent_cap: f.maxRent, amenity_keys: f.facilities, radius_m: f.radiusKm ? f.radiusKm * 1000 : null,
    sort_by: f.sort, page_no: f.page,
  });
  if (error || !Array.isArray(data)) return null;
  const rows = data as { listing: Listing; distance_m: number }[];
  return { items: rows.slice(0,pageSize).map(({ listing, distance_m }) => ({ ...listing, distance_m })), hasNext: rows.length > pageSize && f.page < 200 };
}

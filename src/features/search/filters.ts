export const amenities = {
  wifi: "Wi-Fi", parking: "Chỗ để xe", ac: "Máy lạnh", furnished: "Có nội thất",
  "private-bath": "WC riêng", cooking: "Cho nấu ăn",
} as const;
export type Amenity = keyof typeof amenities;
export const amenityKeys = Object.keys(amenities) as Amenity[];
export const isAmenity = (value: unknown): value is Amenity =>
  typeof value === "string" && Object.hasOwn(amenities, value);

type Input = Record<string, string | string[] | undefined>;
export const radii = [1, 2, 3, 5, 10, 20] as const;
export const pageSize = 12;
const single = (v: Input[string]) => typeof v === "string" ? v.trim() : "";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function parseFilters(p: Input) {
  const max = single(p["gia-toi-da"]);
  const campus = single(p["co-so"]);
  const radius = Number(single(p["ban-kinh"]));
  const sort = single(p.xep);
  const page = single(p.trang);
  const facilities = p["tien-nghi"];
  return {
    q: single(p.q).slice(0,80).replace(/\s+/g," "),
    area: single(p["khu-vuc"]).slice(0,60),
    onlyVacant: single(p["trang-thai"]) === "con-trong",
    maxRent: /^\d{1,9}$/.test(max) ? Number(max) : null,
    campus: uuid.test(campus) ? campus : null,
    radiusKm: radii.find((r) => r === radius) ?? null,
    facilities: Array.from(new Set((Array.isArray(facilities) ? facilities : [facilities]).filter(isAmenity))).sort(),
    sort: sort === "gia-tang" || sort === "gan-nhat" ? sort : "moi",
    page: /^\d{1,3}$/.test(page) ? Math.min(200, Math.max(1, Number(page))) : 1,
    mode: single(p.xem) === "ban-do" ? "map" : "list",
  } as const;
}
export type Filters = ReturnType<typeof parseFilters>;
export function filterLink(f: Filters, change: Partial<Filters> = {}) {
  const v = { ...f, ...change };
  const params = new URLSearchParams();
  if (v.q) params.set("q", v.q);
  if (v.area) params.set("khu-vuc", v.area);
  if (v.onlyVacant) params.set("trang-thai", "con-trong");
  if (v.maxRent !== null) params.set("gia-toi-da", String(v.maxRent));
  if (v.campus) params.set("co-so",v.campus);
  if (v.radiusKm) params.set("ban-kinh",String(v.radiusKm));
  for (const a of v.facilities) params.append("tien-nghi", a);
  if (v.sort !== "moi") params.set("xep",v.sort);
  if (v.page !== 1) params.set("trang",String(v.page));
  if (v.mode === "map") params.set("xem","ban-do");
  return "/phong-tro" + (params.size ? "?" + params.toString() : "");
}
export function distanceLabel(meters: number) {
  const km = meters / 1000;
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(km) + " km";
}

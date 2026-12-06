import { z } from "zod";
const currency = (max: number) => z.string().trim().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(max));
const optional = (max: number) => z.union([z.literal("").transform(() => null), currency(max)]);
const area = z.string().trim().min(2).max(120);
export const fields = z.object({
  campus_id: z.uuid(),
  title: z.string().trim().min(6).max(140),
  description: z.string().trim().min(10).max(4000),
  area,
  rent_vnd: currency(100000000).refine((v) => v > 0),
  deposit_vnd: optional(100000000),
  recurring_vnd: optional(100000000),
  one_time_vnd: optional(100000000),
  electricity_unit_vnd: optional(100000),
  water_unit_vnd: optional(1000000),
  is_demo: z.boolean(),
});
export const photoId = z.uuid();
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const availability = z.enum(["available", "rented"]);
export const transition = z.enum(["approved", "rejected", "hidden"]);
export const photoLimit = 3;
export const photoBytes = 2 * 1024 * 1024;

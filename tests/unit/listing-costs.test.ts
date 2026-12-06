import { expect, test } from "vitest";
import { estimate } from "../../src/features/listings/costs";

test("separates refundable deposit from monthly estimate", () => {
  const result = estimate({ rent_vnd: 2000000, deposit_vnd: 1000000, one_time_vnd: 100000, recurring_vnd: 50000, electricity_unit_vnd: 4000, water_unit_vnd: 20000 });
  expect(result).toEqual({ monthly: 2330000, moveIn: 3100000, monthlyMissing: [], moveInMissing: [] });
});
test("distinguishes zero from unknown and names missing charges", () => {
  const result = estimate({ rent_vnd: 1200000, deposit_vnd: null, one_time_vnd: 0, recurring_vnd: 0, electricity_unit_vnd: null, water_unit_vnd: null });
  expect(result).toEqual({ monthly: 1200000, moveIn: 1200000, monthlyMissing: ["điện", "nước"], moveInMissing: ["tiền cọc"] });
});

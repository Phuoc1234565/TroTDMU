import { expect, test } from "vitest";
import { estimate, previewInvoice, simulateCost } from "../../src/features/listings/costs";

test("separates refundable deposit from monthly estimate", () => {
  const result = estimate({
    rent_vnd: 2000000,
    deposit_vnd: 1000000,
    one_time_vnd: 100000,
    recurring_vnd: 50000,
    electricity_unit_vnd: 4000,
    water_unit_vnd: 20000,
  });
  expect(result).toEqual({
    monthly: 2330000,
    moveIn: 3100000,
    monthlyMissing: [],
    moveInMissing: [],
  });
});

test("distinguishes zero from unknown and names missing charges", () => {
  const result = estimate({
    rent_vnd: 1200000,
    deposit_vnd: null,
    one_time_vnd: 0,
    recurring_vnd: 0,
    electricity_unit_vnd: null,
    water_unit_vnd: null,
  });
  expect(result).toEqual({
    monthly: 1200000,
    moveIn: 1200000,
    monthlyMissing: ["điện", "nước"],
    moveInMissing: ["tiền cọc"],
  });
});

test("simulates shared monthly cost per renter", () => {
  const result = simulateCost(
    {
      rent_vnd: 2400000,
      deposit_vnd: 2400000,
      one_time_vnd: 0,
      recurring_vnd: 100000,
      electricity_unit_vnd: 3500,
      water_unit_vnd: 15000,
    },
    { renters: 2, kwh: 100, waterM3: 6 },
  );
  expect(result).toEqual({
    electricTotal: 350000,
    waterTotal: 90000,
    totalMonthly: 2940000,
    perPerson: 1470000,
  });
});

test("previews invoice totals and detects reversed meter readings", () => {
  expect(
    previewInvoice({
      rent: 2000000,
      otherFees: 30000,
      electricityStart: 100,
      electricityEnd: 120,
      electricityRate: 3500,
      waterStart: 10,
      waterEnd: 15,
      waterRate: 10000,
    }),
  ).toEqual({
    elecInvalid: false,
    waterInvalid: false,
    elecKwh: 20,
    waterM3: 5,
    elecCost: 70000,
    waterCost: 50000,
    total: 2150000,
  });

  const invalid = previewInvoice({
    rent: 2000000,
    otherFees: 0,
    electricityStart: 200,
    electricityEnd: 150,
    electricityRate: 3500,
    waterStart: 10,
    waterEnd: 10,
    waterRate: 10000,
  });
  expect(invalid.elecInvalid).toBe(true);
  expect(invalid.waterInvalid).toBe(false);
});

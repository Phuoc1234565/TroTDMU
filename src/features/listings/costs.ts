export type CostFields = {
  rent_vnd: number;
  deposit_vnd: number | null;
  recurring_vnd: number | null;
  one_time_vnd: number | null;
  electricity_unit_vnd: number | null;
  water_unit_vnd: number | null;
};

export const vnd = (amount: number) => new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
export const usage = { electricity: 50, water: 4, renters: 1 } as const;

export function estimate(costs: CostFields) {
  const monthlyMissing = [
    costs.recurring_vnd === null && "phí định kỳ",
    costs.electricity_unit_vnd === null && "điện",
    costs.water_unit_vnd === null && "nước",
  ].filter(Boolean);
  const moveInMissing = [
    costs.deposit_vnd === null && "tiền cọc",
    costs.one_time_vnd === null && "phí một lần",
  ].filter(Boolean);
  return {
    monthly:
      costs.rent_vnd +
      (costs.recurring_vnd ?? 0) +
      (costs.electricity_unit_vnd ?? 0) * usage.electricity +
      (costs.water_unit_vnd ?? 0) * usage.water,
    moveIn: costs.rent_vnd + (costs.deposit_vnd ?? 0) + (costs.one_time_vnd ?? 0),
    monthlyMissing,
    moveInMissing,
  };
}

export function simulateCost(
  costs: CostFields,
  options: { renters: number; kwh: number; waterM3: number },
) {
  const safeRenters = Math.max(1, Math.round(options.renters));
  const safeKwh = Math.max(0, options.kwh);
  const safeWater = Math.max(0, options.waterM3);
  const electricTotal =
    costs.electricity_unit_vnd !== null ? costs.electricity_unit_vnd * safeKwh : 0;
  const waterTotal = costs.water_unit_vnd !== null ? costs.water_unit_vnd * safeWater : 0;
  const totalMonthly = costs.rent_vnd + (costs.recurring_vnd ?? 0) + electricTotal + waterTotal;
  return {
    totalMonthly,
    perPerson: Math.round(totalMonthly / safeRenters),
    electricTotal,
    waterTotal,
  };
}

export function previewInvoice(input: {
  rent: number;
  otherFees: number;
  electricityStart: number;
  electricityEnd: number;
  electricityRate: number;
  waterStart: number;
  waterEnd: number;
  waterRate: number;
}) {
  const elecDiff = input.electricityEnd - input.electricityStart;
  const waterDiff = input.waterEnd - input.waterStart;
  const elecKwh = Math.max(0, elecDiff);
  const waterM3 = Math.max(0, waterDiff);
  const elecCost = elecKwh * Math.max(0, input.electricityRate);
  const waterCost = waterM3 * Math.max(0, input.waterRate);
  const total = Math.max(0, input.rent) + Math.max(0, input.otherFees) + elecCost + waterCost;
  return {
    elecInvalid: elecDiff < 0,
    waterInvalid: waterDiff < 0,
    elecKwh,
    waterM3,
    elecCost,
    waterCost,
    total,
  };
}

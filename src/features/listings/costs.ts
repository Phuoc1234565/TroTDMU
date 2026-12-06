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
    monthly: costs.rent_vnd + (costs.recurring_vnd ?? 0) +
      (costs.electricity_unit_vnd ?? 0) * usage.electricity +
      (costs.water_unit_vnd ?? 0) * usage.water,
    moveIn: costs.rent_vnd + (costs.deposit_vnd ?? 0) + (costs.one_time_vnd ?? 0),
    monthlyMissing, moveInMissing,
  };
}

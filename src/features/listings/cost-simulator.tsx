"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { simulateCost, usage, vnd, type CostFields } from "./costs";

export function CostSimulator({ item }: { item: CostFields }) {
  const [renters, setRenters] = useState<number>(usage.renters);
  const [kwh, setKwh] = useState<number>(usage.electricity);
  const [waterM3, setWaterM3] = useState<number>(usage.water);

  const hasElectric = item.electricity_unit_vnd !== null;
  const hasWater = item.water_unit_vnd !== null;
  const { totalMonthly, perPerson } = simulateCost(item, { renters, kwh, waterM3 });

  const missing: string[] = [];
  if (item.recurring_vnd === null) missing.push("phí định kỳ");
  if (!hasElectric) missing.push("điện");
  if (!hasWater) missing.push("nước");

  return (
    <div className="cost-simulator" aria-label="Tính thử tiền phòng theo nhu cầu">
      <div className="cost-simulator-head">
        <h3>
          <Users size={18} aria-hidden="true" />
          Tính thử chi phí nếu ở ghép hoặc dùng điện nước nhiều hơn
        </h3>
        <small>Bấm + / − để xem số tiền chia theo đầu người</small>
      </div>
      <div className="stepper-row">
        <div className="stepper-box">
          <label id="sim-renters-label">Số người ở</label>
          <div className="stepper-controls" role="group" aria-labelledby="sim-renters-label">
            <button
              type="button"
              aria-label="Giảm số người ở"
              disabled={renters <= 1}
              onClick={() => setRenters((n) => Math.max(1, n - 1))}
            >
              −
            </button>
            <strong>{renters} người</strong>
            <button
              type="button"
              aria-label="Tăng số người ở"
              disabled={renters >= 4}
              onClick={() => setRenters((n) => Math.min(4, n + 1))}
            >
              +
            </button>
          </div>
        </div>
        {hasElectric && (
          <div className="stepper-box">
            <label id="sim-kwh-label">Điện dự kiến / tháng</label>
            <div className="stepper-controls" role="group" aria-labelledby="sim-kwh-label">
              <button
                type="button"
                aria-label="Giảm mức điện dự kiến"
                disabled={kwh <= 0}
                onClick={() => setKwh((n) => Math.max(0, n - 25))}
              >
                −
              </button>
              <strong>{kwh} kWh</strong>
              <button
                type="button"
                aria-label="Tăng mức điện dự kiến"
                disabled={kwh >= 400}
                onClick={() => setKwh((n) => Math.min(400, n + 25))}
              >
                +
              </button>
            </div>
          </div>
        )}
        {hasWater && (
          <div className="stepper-box">
            <label id="sim-water-label">Nước dự kiến / tháng</label>
            <div className="stepper-controls" role="group" aria-labelledby="sim-water-label">
              <button
                type="button"
                aria-label="Giảm mức nước dự kiến"
                disabled={waterM3 <= 0}
                onClick={() => setWaterM3((n) => Math.max(0, n - 2))}
              >
                −
              </button>
              <strong>{waterM3} m³</strong>
              <button
                type="button"
                aria-label="Tăng mức nước dự kiến"
                disabled={waterM3 >= 30}
                onClick={() => setWaterM3((n) => Math.min(30, n + 2))}
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="cost-sim-results">
        <div className="cost-sim-card">
          <span>Tổng cả phòng / tháng</span>
          <strong>{vnd(totalMonthly)}</strong>
        </div>
        <div className="cost-sim-card is-primary">
          <span>Chia {renters} người · Mỗi người trả</span>
          <strong>{vnd(perPerson)}</strong>
        </div>
      </div>
      {missing.length > 0 && (
        <small>Chưa bao gồm {missing.join(", ")} do tin chưa ghi đơn giá.</small>
      )}
    </div>
  );
}

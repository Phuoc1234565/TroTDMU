"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { previewInvoice, vnd } from "@/features/listings/costs";
import { addTenantInvoice } from "./actions";

type ContractOption = {
  id: string;
  contract_code: string;
  room_label: string;
  monthly_rent: number;
};

const billFields = [
  ["rent", "Tiền phòng (₫)", 100000000],
  ["other_fees", "Phí khác (₫)", 100000000],
  ["electricity_start", "Điện đầu kỳ (kWh)", 10000000],
  ["electricity_end", "Điện cuối kỳ (kWh)", 10000000],
  ["electricity_rate", "Đơn giá điện (₫/kWh)", 1000000],
  ["water_start", "Nước đầu kỳ (m³)", 10000000],
  ["water_end", "Nước cuối kỳ (m³)", 10000000],
  ["water_rate", "Đơn giá nước (₫/m³)", 1000000],
] as const;

type FieldKey = (typeof billFields)[number][0];

export function InvoiceForm({ contracts }: { contracts: ContractOption[] }) {
  const [tenancyId, setTenancyId] = useState("");
  const [vals, setVals] = useState<Record<FieldKey, string>>({
    rent: "",
    other_fees: "",
    electricity_start: "",
    electricity_end: "",
    electricity_rate: "",
    water_start: "",
    water_end: "",
    water_rate: "",
  });

  const handleContractChange = (id: string) => {
    setTenancyId(id);
    const found = contracts.find((c) => c.id === id);
    if (found && vals.rent === "") {
      setVals((old) => ({ ...old, rent: String(found.monthly_rent) }));
    }
  };

  const num = (key: FieldKey) => {
    const n = Number(vals[key]);
    return vals[key] !== "" && Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const summary = previewInvoice({
    rent: num("rent"),
    otherFees: num("other_fees"),
    electricityStart: num("electricity_start"),
    electricityEnd: num("electricity_end"),
    electricityRate: num("electricity_rate"),
    waterStart: num("water_start"),
    waterEnd: num("water_end"),
    waterRate: num("water_rate"),
  });

  const elecInvalid =
    vals.electricity_start !== "" && vals.electricity_end !== "" && summary.elecInvalid;
  const waterInvalid = vals.water_start !== "" && vals.water_end !== "" && summary.waterInvalid;
  const hasAny = Object.values(vals).some((v) => v !== "");

  return (
    <form action={addTenantInvoice} className="student-budget">
      <label>
        Hợp đồng
        <select
          name="tenancy_id"
          required
          value={tenancyId}
          onChange={(e) => handleContractChange(e.target.value)}
        >
          <option value="" disabled>
            Chọn hợp đồng
          </option>
          {contracts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.contract_code} · {c.room_label}
            </option>
          ))}
        </select>
      </label>
      <div className="student-input-grid">
        <label>
          Kỳ hóa đơn (YYYY-MM)
          <input
            name="period"
            required
            placeholder="2026-12"
            pattern="[0-9]{4}-[0-9]{2}"
            maxLength={7}
          />
        </label>
        <label>
          Hạn thu
          <input type="date" required name="due_on" />
        </label>
        {billFields.map(([key, label, max]) => (
          <label key={key}>
            {label}
            <input
              required
              name={key}
              type="number"
              min="0"
              max={max}
              step="1"
              value={vals[key]}
              onChange={(e) => setVals((old) => ({ ...old, [key]: e.target.value }))}
            />
          </label>
        ))}
      </div>

      {(elecInvalid || waterInvalid) && (
        <p className="listing-error" role="alert">
          Chỉ số cuối kỳ không được nhỏ hơn đầu kỳ.
        </p>
      )}

      {hasAny && !elecInvalid && !waterInvalid && (
        <div className="invoice-preview" aria-label="Tạm tính hóa đơn">
          <span className="preset-title">
            <Calculator size={15} aria-hidden="true" /> Tự động tính thử trước khi lưu:
          </span>
          <div className="invoice-preview-row">
            <span>Tiền phòng + phí khác</span>
            <span>{vnd(num("rent") + num("other_fees"))}</span>
          </div>
          <div className="invoice-preview-row">
            <span>Điện ({summary.elecKwh} kWh)</span>
            <span>{vnd(summary.elecCost)}</span>
          </div>
          <div className="invoice-preview-row">
            <span>Nước ({summary.waterM3} m³)</span>
            <span>{vnd(summary.waterCost)}</span>
          </div>
          <div className="invoice-preview-row invoice-preview-total">
            <span>Tổng hóa đơn dự kiến</span>
            <span>{vnd(summary.total)}</span>
          </div>
        </div>
      )}

      <Button type="submit">Lưu hóa đơn</Button>
    </form>
  );
}

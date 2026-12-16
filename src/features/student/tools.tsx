"use client";

import { useActionState, useState } from "react";
import { Calculator, Check, CheckCircle2, Copy, ListChecks, Sparkles } from "lucide-react";
import { vnd } from "@/features/listings/costs";
import { Button } from "@/components/ui/button";
import { changeStudentName } from "./actions";

const costFields = [
  ["budget", "Ngân sách mỗi tháng"],
  ["rent", "Tiền thuê mỗi tháng"],
  ["fees", "Điện, nước và phí mỗi tháng"],
  ["deposit", "Tiền cọc"],
  ["oneTime", "Phí một lần khi vào"],
] as const;

const initial = { budget: "", rent: "", fees: "", deposit: "", oneTime: "" };

const budgetPresets = [
  {
    label: "Phòng cơ bản ~1,8tr",
    values: { budget: "2500000", rent: "1800000", fees: "250000", deposit: "1800000", oneTime: "0" },
  },
  {
    label: "Phòng máy lạnh ~2,5tr",
    values: { budget: "3200000", rent: "2500000", fees: "400000", deposit: "2500000", oneTime: "100000" },
  },
  {
    label: "Ở ghép chia đôi ~1,2tr",
    values: { budget: "1800000", rent: "1200000", fees: "200000", deposit: "1200000", oneTime: "0" },
  },
] as const;

export function BudgetTool() {
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const ready = Number(values.rent) > 0;
  const monthly = Number(values.rent) + Number(values.fees);
  const entry = Number(values.rent) + Number(values.deposit) + Number(values.oneTime);
  const diff = Number(values.budget) - monthly;
  const monthlyMissing = !values.fees;
  const entryMissing = [!values.deposit && "tiền cọc", !values.oneTime && "phí một lần"].filter(
    Boolean,
  );

  return (
    <section id="ngan-sach" className="student-note student-anchor">
      <div className="student-note-title">
        <Calculator size={22} aria-hidden="true" />
        <h2>Tính ngân sách</h2>
      </div>
      <p>Nhập số tiền VND để tự tính. Điền 0 nếu chắc chắn không mất phí.</p>

      <div className="preset-box" style={{ marginTop: "12px" }}>
        <span className="preset-title">
          <Sparkles size={14} aria-hidden="true" /> Điền thử mức phổ biến:
        </span>
        <div className="preset-chips">
          {budgetPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="preset-chip"
              onClick={() => {
                setValues({ ...preset.values });
                setSubmitted(true);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form
        className="student-budget"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
      >
        <div className="student-input-grid">
          {costFields.map(([id, label]) => {
            const raw = values[id];
            const numeric = Number(raw);
            return (
              <label key={id}>
                {label}
                <input
                  type="number"
                  inputMode="numeric"
                  min={id === "rent" ? 1 : 0}
                  max="100000000"
                  step="1"
                  required={id === "rent"}
                  value={raw}
                  onChange={(e) => {
                    setSubmitted(false);
                    setValues({ ...values, [id]: e.target.value });
                  }}
                  placeholder={id === "rent" ? "Ví dụ: 1800000" : "Chưa nhập"}
                />
                {raw !== "" && Number.isFinite(numeric) && numeric >= 0 && (
                  <small className="money-hint">= {vnd(numeric)}</small>
                )}
              </label>
            );
          })}
        </div>
        <Button type="submit">Tính chi phí</Button>
      </form>
      {submitted && ready && (
        <div className="student-budget-result" role="status">
          <p>
            <strong>Mỗi tháng: {vnd(monthly)}</strong>
            {monthlyMissing ? " · Chưa gồm điện, nước và phí." : ""}
          </p>
          <p>
            <strong>Cần khi vào: {vnd(entry)}</strong> · Giả định trả trước một tháng thuê
            {entryMissing.length ? "; chưa gồm " + entryMissing.join(", ") : ""}.
          </p>
          {values.budget && (
            <p>
              {diff >= 0 ? "Còn lại" : "Vượt ngân sách"} {vnd(Math.abs(diff))}
              {monthlyMissing ? " theo các khoản đã nhập." : "."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

const checklist = [
  "Hỏi lại phòng còn trống và phí điện, nước, internet.",
  "Đi thử từ phòng đến trường vào giờ học.",
  "Kiểm tra khóa cửa, nước và các chỗ xuống cấp.",
  "Đọc điều kiện hoàn cọc trước khi chuyển tiền.",
];

export function VisitChecklist() {
  const [done, setDone] = useState<boolean[]>([]);
  const count = done.filter(Boolean).length;
  return (
    <section id="di-xem-phong" className="student-note student-anchor">
      <div className="student-note-title">
        <ListChecks size={22} aria-hidden="true" />
        <h2>Checklist đi xem phòng</h2>
      </div>
      <p role="status">
        <CheckCircle2 size={15} aria-hidden="true" /> Đã kiểm tra {count}/{checklist.length} mục
      </p>
      <ul className="student-checklist">
        {checklist.map((item, i) => (
          <li key={item}>
            <label>
              <input
                type="checkbox"
                checked={Boolean(done[i])}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setDone((old) => {
                    const next = [...old];
                    next[i] = checked;
                    return next;
                  });
                }}
              />
              {item}
            </label>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        type="button"
        disabled={count === 0}
        onClick={() => setDone([])}
      >
        Bỏ đánh dấu
      </Button>
      <p>Checklist dùng ngay trên trang này, không lưu lên tài khoản.</p>
    </section>
  );
}

export function StudentNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(changeStudentName, {});
  return (
    <form action={action} className="student-budget">
      <label>
        Tên hiển thị
        <input name="display_name" maxLength={80} defaultValue={state.name ?? name} />
      </label>
      {state.error && <p role="alert">{state.error}</p>}
      {state.name !== undefined && <p role="status">Đã lưu tên hiển thị.</p>}
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Đang lưu…" : "Cập nhật tên"}
      </Button>
    </form>
  );
}

export function CopyCodeButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button type="button" variant="outline" className="button-sm" onClick={handleCopy}>
      {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      {copied ? "Đã sao chép!" : "Sao chép mã"}
    </Button>
  );
}

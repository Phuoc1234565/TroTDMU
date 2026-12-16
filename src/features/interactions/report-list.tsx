"use client";

import { useState } from "react";
import { ReportReview } from "./forms";

export type ReportEntry = {
  id: string;
  listing_id: string;
  title: string;
  reasonLabel: string;
  detail: string | null;
  status: "open" | "resolved" | "dismissed";
  statusLabel: string;
  dateText: string;
};

type FilterKey = "all" | "open" | "resolved" | "dismissed";

export function ReportList({ items }: { items: ReportEntry[] }) {
  const [filter, setFilter] = useState<FilterKey>("all");

  const filtered = items.filter((r) => filter === "all" || r.status === filter);
  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Tất cả", count: items.length },
    { key: "open", label: "Đang chờ", count: items.filter((r) => r.status === "open").length },
    {
      key: "resolved",
      label: "Đã xử lý",
      count: items.filter((r) => r.status === "resolved").length,
    },
    {
      key: "dismissed",
      label: "Đã bác",
      count: items.filter((r) => r.status === "dismissed").length,
    },
  ];

  return (
    <div className="listing-stack">
      <div className="toolbar-card">
        <div className="filter-pills" role="group" aria-label="Lọc báo cáo theo trạng thái">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              className="filter-pill"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>
      </div>

      {!filtered.length ? (
        <div className="empty">
          <h2>Không có báo cáo ở mục này</h2>
          <p>Thử chọn thẻ Tất cả để xem các báo cáo khác.</p>
        </div>
      ) : (
        filtered.map((r) => (
          <article key={r.id} className="listing-surface listing-stack">
            <div className="listing-badges">
              <span
                className={`listing-badge ${
                  r.status === "open"
                    ? "badge-pending"
                    : r.status === "resolved"
                      ? "badge-approved"
                      : "badge-hidden"
                }`}
              >
                {r.statusLabel}
              </span>
            </div>
            <h2>{r.title}</h2>
            <p>
              {r.statusLabel} · {r.dateText}
            </p>
            <p>
              <strong>Lý do:</strong> {r.reasonLabel}
            </p>
            {r.detail && <p>{r.detail}</p>}
            {r.status === "open" && <ReportReview id={r.id} />}
          </article>
        ))
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { vnd } from "./costs";
import type { ManagedListing } from "./data";
import { ReviewForm } from "./forms";
import { Badges, Costs, dateLabel, Photo, reviewNames } from "./presentation";

type ModerationEvent = {
  listing_id: string;
  new_status: string;
  reason: string | null;
  created_at: string;
};

type StatusFilter = "all" | "pending" | "approved" | "rejected" | "hidden";

export function AdminModerationList({
  items,
  events,
}: {
  items: ManagedListing[];
  events: ModerationEvent[];
}) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (filter !== "all" && item.review_status !== filter) return false;
    if (q) {
      const hay = `${item.title} ${item.area} ${item.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tabs: { key: StatusFilter; label: string; count: number }[] = [
    { key: "all", label: "Tất cả", count: items.length },
    {
      key: "pending",
      label: "Chờ duyệt",
      count: items.filter((i) => i.review_status === "pending").length,
    },
    {
      key: "approved",
      label: "Đã duyệt",
      count: items.filter((i) => i.review_status === "approved").length,
    },
    {
      key: "rejected",
      label: "Từ chối",
      count: items.filter((i) => i.review_status === "rejected").length,
    },
    {
      key: "hidden",
      label: "Đã ẩn",
      count: items.filter((i) => i.review_status === "hidden").length,
    },
  ];

  return (
    <div className="listing-stack">
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="filter-pills" role="group" aria-label="Lọc tin theo trạng thái duyệt">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className="filter-pill"
                aria-pressed={filter === tab.key}
                onClick={() => setFilter(tab.key)}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
          <div className="toolbar-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm tin cần duyệt"
              placeholder="Tìm theo tiêu đề hoặc khu vực..."
            />
          </div>
        </div>
      </div>

      {!filtered.length ? (
        <div className="empty">
          <h2>Không có tin khớp bộ lọc</h2>
          <p>Thử chọn lại thẻ Tất cả hoặc xóa từ khóa tìm kiếm.</p>
        </div>
      ) : (
        filtered.map((item) => {
          const event = events.find((entry) => entry.listing_id === item.id);
          return (
            <article className="listing-surface listing-stack" key={item.id}>
              <Badges item={item} review={item.review_status} />
              <h2>{item.title}</h2>
              <p>
                {item.area} · <strong>{vnd(item.rent_vnd)}</strong>/tháng · Xác nhận{" "}
                {dateLabel(item.confirmed_at)}
              </p>
              <div className="listing-description">{item.description}</div>
              {item.photo_ids.length > 0 && (
                <div className="listing-photos">
                  {item.photo_ids.map((id, index) => (
                    <Photo key={id} item={item} photo={id} index={index} />
                  ))}
                </div>
              )}
              <details>
                <summary>Xem chi phí và nhật ký gần nhất</summary>
                <Costs item={item} />
                {event && (
                  <p>
                    {reviewNames[event.new_status as keyof typeof reviewNames]} ·{" "}
                    {dateLabel(event.created_at)}
                    {event.reason ? ` · ${event.reason}` : ""}
                  </p>
                )}
              </details>
              <ReviewForm item={item} />
            </article>
          );
        })
      )}
    </div>
  );
}

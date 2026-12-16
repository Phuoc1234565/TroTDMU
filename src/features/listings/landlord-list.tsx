"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { vnd } from "./costs";
import type { ManagedListing } from "./data";
import { AvailabilityForm } from "./forms";
import { Badges, dateLabel, Photo } from "./presentation";

type FilterKey = "all" | "available" | "pending" | "expired";

export function LandlordList({
  items,
  nowMs,
}: {
  items: ManagedListing[];
  nowMs: number;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const isExpired = (item: ManagedListing) => new Date(item.expires_at).getTime() <= nowMs;

  const filtered = items.filter((item) => {
    if (filter === "available" && item.availability !== "available") return false;
    if (filter === "pending" && item.review_status !== "pending") return false;
    if (filter === "expired" && !isExpired(item)) return false;
    if (q) {
      const hay = `${item.title} ${item.area}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Tất cả", count: items.length },
    {
      key: "available",
      label: "Còn phòng",
      count: items.filter((i) => i.availability === "available").length,
    },
    {
      key: "pending",
      label: "Chờ duyệt",
      count: items.filter((i) => i.review_status === "pending").length,
    },
    {
      key: "expired",
      label: "Cần xác nhận lại",
      count: items.filter(isExpired).length,
    },
  ];

  return (
    <div className="listing-stack">
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="filter-pills" role="group" aria-label="Lọc danh sách tin của bạn">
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
          <div className="toolbar-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Tìm tin phòng của tôi"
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
        <div className="listing-stack">
          {filtered.map((item) => {
            const expired = isExpired(item);
            return (
              <article className="listing-surface listing-managed" key={item.id}>
                <Photo item={item} photo={item.photo_ids[0]} />
                <div className="listing-managed-body">
                  <Badges item={item} review={item.review_status} />
                  <h2>{item.title}</h2>
                  <p>
                    {item.area} · <strong>{vnd(item.rent_vnd)}</strong>/tháng
                  </p>
                  <p>
                    Xác nhận {dateLabel(item.confirmed_at)} · Hết hạn {dateLabel(item.expires_at)}
                  </p>
                  <div className="listing-inline">
                    <Link className="back" href={`/chu-tro/${item.id}`}>
                      Sửa tin
                    </Link>
                    {item.review_status === "approved" && !expired && (
                      <Link className="back" href={`/phong-tro/${item.slug}`}>
                        Xem tin công khai
                      </Link>
                    )}
                  </div>
                  {expired && (
                    <p className="listing-notice is-warn">
                      Tin hết hạn hiển thị. Chọn tình trạng và bấm Cập nhật tình trạng để xác nhận
                      lại.
                    </p>
                  )}
                  <AvailabilityForm item={item} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, GitCompareArrows, Trash2, X } from "lucide-react";
import { estimate, vnd } from "@/features/listings/costs";
import { amenities, amenityKeys } from "@/features/search/filters";
import { useCompare, type CompareItem } from "./compare-context";

export function CompareButton({ item }: { item: CompareItem }) {
  const ctx = useCompare();
  const [notice, setNotice] = useState("");
  if (!ctx) return null;

  const active = ctx.has(item.id);
  const full = !active && ctx.items.length >= 3;

  const handleClick = () => {
    const result = ctx.toggle(item);
    if (result === "full") {
      setNotice("Đã đủ 3 phòng để so sánh.");
    } else {
      setNotice("");
    }
  };

  return (
    <span className="compare-btn-wrap">
      <button
        type="button"
        className={`compare-btn ${active ? "is-active" : ""}`}
        aria-pressed={active}
        onClick={handleClick}
        title={full ? "Đã chọn đủ 3 phòng — bấm để mở bảng so sánh" : active ? "Bỏ khỏi danh sách so sánh" : "Thêm vào bảng so sánh (tối đa 3 phòng)"}
      >
        {active ? <Check size={14} aria-hidden="true" /> : <GitCompareArrows size={14} aria-hidden="true" />}
        <span>{active ? "Đang so sánh" : "So sánh"}</span>
      </button>
      {notice && <small className="compare-hint">{notice}</small>}
    </span>
  );
}

export function CompareTray() {
  const ctx = useCompare();
  if (!ctx || ctx.items.length === 0) return null;

  const { items, remove, clear, isOpen, setIsOpen } = ctx;
  const computed = items.map((item) => ({ item, est: estimate(item) }));
  const minMonthly = Math.min(...computed.map((x) => x.est.monthly));
  const minMoveIn = Math.min(...computed.map((x) => x.est.moveIn));

  return (
    <>
      <aside className="compare-tray" aria-label="Thanh so sánh phòng">
        <div className="compare-tray-inner">
          <div className="compare-tray-info">
            <GitCompareArrows size={18} aria-hidden="true" />
            <div>
              <strong>Đã chọn {items.length}/3 phòng để so sánh</strong>
              <div className="compare-tray-chips">
                {items.map((item) => (
                  <span key={item.id} className="compare-chip">
                    <span>{item.title}</span>
                    <button
                      type="button"
                      aria-label={`Bỏ so sánh ${item.title}`}
                      onClick={() => remove(item.id)}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="compare-tray-actions">
            <button
              type="button"
              className="button button-primary compare-open-btn"
              onClick={() => setIsOpen(true)}
            >
              So sánh ngay ({items.length})
            </button>
            <button
              type="button"
              className="button button-outline compare-clear-btn"
              onClick={clear}
              aria-label="Xóa tất cả phòng đang so sánh"
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Xóa</span>
            </button>
          </div>
        </div>
      </aside>

      {isOpen && (
        <div
          className="compare-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div className="compare-modal">
            <div className="compare-modal-head">
              <div>
                <p className="eyebrow">SO SÁNH TRỰC QUAN</p>
                <h2 id="compare-modal-title">So sánh {items.length} phòng đã chọn</h2>
              </div>
              <button
                type="button"
                className="compare-close-btn"
                aria-label="Đóng bảng so sánh"
                onClick={() => setIsOpen(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <p className="compare-modal-note">
              Ô tô xanh là mức chi phí thấp nhất trong các phòng đang chọn. Ước tính tháng tính cho 1 người (50 kWh điện, 4 m³ nước nếu có đơn giá).
            </p>
            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col">Tiêu chí</th>
                    {computed.map(({ item }) => (
                      <th scope="col" key={item.id}>
                        <div className="compare-col-head">
                          <Link href={`/phong-tro/${item.slug}`} onClick={() => setIsOpen(false)}>
                            {item.title}
                          </Link>
                          <button
                            type="button"
                            className="compare-col-remove"
                            onClick={() => remove(item.id)}
                          >
                            Bỏ chọn
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Khu vực</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}>{item.area}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Trạng thái</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}>
                        <span className={`listing-badge ${item.availability === "rented" ? "quiet" : ""}`}>
                          {item.availability === "available" ? "Còn phòng" : "Đã thuê"}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Tiền thuê / tháng</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}><strong>{vnd(item.rent_vnd)}</strong></td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Ước tính / tháng</th>
                    {computed.map(({ item, est }) => (
                      <td key={item.id} className={items.length > 1 && est.monthly === minMonthly ? "compare-best" : ""}>
                        <strong>{vnd(est.monthly)}</strong>
                        {est.monthlyMissing.length > 0 && (
                          <small className="compare-sub">Chưa gồm {est.monthlyMissing.join(", ")}</small>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Chuẩn bị khi vào</th>
                    {computed.map(({ item, est }) => (
                      <td key={item.id} className={items.length > 1 && est.moveIn === minMoveIn ? "compare-best" : ""}>
                        <strong>{vnd(est.moveIn)}</strong>
                        {est.moveInMissing.length > 0 && (
                          <small className="compare-sub">Chưa gồm {est.moveInMissing.join(", ")}</small>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Tiền cọc</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}>{item.deposit_vnd !== null ? vnd(item.deposit_vnd) : "Chưa rõ"}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Giá điện / nước</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}>
                        <div>Điện: {item.electricity_unit_vnd !== null ? `${vnd(item.electricity_unit_vnd)}/kWh` : "Chưa rõ"}</div>
                        <div>Nước: {item.water_unit_vnd !== null ? `${vnd(item.water_unit_vnd)}/m³` : "Chưa rõ"}</div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Tiện nghi</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}>
                        <div className="compare-amenities">
                          {amenityKeys.map((key) => {
                            const hasIt = item.amenities?.includes(key);
                            return (
                              <span key={key} className={hasIt ? "has" : "no"}>
                                {hasIt ? "✓ " : "— "}
                                {amenities[key]}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Xem phòng</th>
                    {computed.map(({ item }) => (
                      <td key={item.id}>
                        <Link
                          href={`/phong-tro/${item.slug}`}
                          className="button button-primary compare-detail-link"
                          onClick={() => setIsOpen(false)}
                        >
                          Xem chi tiết
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

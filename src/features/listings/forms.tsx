"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { estimate, vnd } from "./costs";
import { review, saveListing, setAvailability, type Result } from "./actions";
import type { ManagedListing } from "./data";
import { amenities, amenityKeys } from "@/features/search/filters";

const empty: Result = {};

function Feedback({ state }: { state: Result }) {
  return (
    <>
      {state.error && (
        <p className="listing-error" role="alert">
          {state.error}
        </p>
      )}
      {state.done && <p role="status">{state.done}</p>}
    </>
  );
}

const money = [
  ["rent_vnd", "Tiền thuê / tháng", true],
  ["deposit_vnd", "Tiền cọc", false],
  ["recurring_vnd", "Phí định kỳ / tháng", false],
  ["one_time_vnd", "Phí một lần khi vào", false],
  ["electricity_unit_vnd", "Điện / kWh", false],
  ["water_unit_vnd", "Nước / m³", false],
] as const;

type MoneyKey = (typeof money)[number][0];

const areaQuickPicks = [
  { label: "Cổng TDMU / Phú Hòa", area: "Khu Phú Hòa", lat: "10.98", lng: "106.67" },
  { label: "Phú Lợi", area: "Khu Phú Lợi", lat: "10.99", lng: "106.66" },
  { label: "Hiệp Thành", area: "Khu Hiệp Thành", lat: "11.00", lng: "106.65" },
  { label: "Chánh Nghĩa", area: "Khu Chánh Nghĩa", lat: "10.97", lng: "106.66" },
  { label: "Phú Cường", area: "Khu Phú Cường", lat: "10.98", lng: "106.65" },
] as const;

const reviewReasonPresets = [
  "Thiếu thông tin chi phí điện nước hoặc tiền cọc rõ ràng.",
  "Ảnh phòng chưa rõ ràng hoặc chưa phù hợp.",
  "Mô tả chứa số điện thoại hoặc địa chỉ chi tiết.",
  "Tin có dấu hiệu trùng lặp với tin đã đăng.",
] as const;

export function ListingForm({
  item,
  campuses,
  photos,
  photosEnabled,
}: {
  item?: ManagedListing;
  campuses: { id: string; name: string }[];
  photos?: React.ReactNode;
  photosEnabled: boolean;
}) {
  const [state, action, pending] = useActionState(saveListing.bind(null, item?.id ?? null), empty);
  const [area, setArea] = useState(item?.area ?? "");
  const [lat, setLat] = useState(item?.approx_lat !== undefined ? String(item.approx_lat) : "");
  const [lng, setLng] = useState(item?.approx_lng !== undefined ? String(item.approx_lng) : "");
  const [costs, setCosts] = useState<Record<MoneyKey, string>>({
    rent_vnd: item?.rent_vnd !== undefined ? String(item.rent_vnd) : "",
    deposit_vnd: item?.deposit_vnd !== null && item?.deposit_vnd !== undefined ? String(item.deposit_vnd) : "",
    recurring_vnd: item?.recurring_vnd !== null && item?.recurring_vnd !== undefined ? String(item.recurring_vnd) : "",
    one_time_vnd: item?.one_time_vnd !== null && item?.one_time_vnd !== undefined ? String(item.one_time_vnd) : "",
    electricity_unit_vnd:
      item?.electricity_unit_vnd !== null && item?.electricity_unit_vnd !== undefined
        ? String(item.electricity_unit_vnd)
        : "",
    water_unit_vnd:
      item?.water_unit_vnd !== null && item?.water_unit_vnd !== undefined
        ? String(item.water_unit_vnd)
        : "",
  });
  const [previews, setPreviews] = useState<{ name: string; url: string; sizeMb: string; tooBig: boolean }[]>([]);
  const [fileWarning, setFileWarning] = useState("");
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const parseOpt = (val: string) => {
    if (val.trim() === "") return null;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
  };

  const rentNum = parseOpt(costs.rent_vnd) ?? 0;
  const previewCost =
    rentNum > 0
      ? estimate({
          rent_vnd: rentNum,
          deposit_vnd: parseOpt(costs.deposit_vnd),
          recurring_vnd: parseOpt(costs.recurring_vnd),
          one_time_vnd: parseOpt(costs.one_time_vnd),
          electricity_unit_vnd: parseOpt(costs.electricity_unit_vnd),
          water_unit_vnd: parseOpt(costs.water_unit_vnd),
        })
      : null;

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    const list = Array.from(e.currentTarget.files ?? []);
    if (!list.length) {
      previewUrlsRef.current = [];
      setPreviews([]);
      setFileWarning("");
      return;
    }
    const next = list.slice(0, 3).map((file) => {
      const url = URL.createObjectURL(file);
      return {
        name: file.name,
        url,
        sizeMb: (file.size / (1024 * 1024)).toFixed(2),
        tooBig: file.size > 2 * 1024 * 1024,
      };
    });
    previewUrlsRef.current = next.map((p) => p.url);
    setPreviews(next);

    const totalBytes = list.reduce((sum, f) => sum + f.size, 0);
    if (list.length > 3) {
      setFileWarning("Bạn đã chọn hơn 3 ảnh — hệ thống chỉ cho phép tối đa 3 ảnh mỗi tin.");
    } else if (next.some((p) => p.tooBig) || totalBytes > 3_500_000) {
      setFileWarning("Dung lượng ảnh vượt giới hạn (tối đa 2 MB/ảnh và 3,5 MB/lượt gửi).");
    } else {
      setFileWarning("");
    }
  };

  return (
    <form className="listing-form listing-surface" action={action}>
      <fieldset>
        <legend>Bước 1 · Thông tin cơ bản</legend>
        <label>
          Tiêu đề
          <input
            name="title"
            required
            minLength={6}
            maxLength={140}
            placeholder="Ví dụ: Phòng có gác gần cổng TDMU, giờ tự do"
            defaultValue={item?.title}
          />
        </label>
        <label>
          Mô tả
          <textarea
            name="description"
            required
            minLength={10}
            maxLength={4000}
            placeholder="Mô tả diện tích, giờ giấc, lối đi, an ninh... Lưu ý không ghi số điện thoại hay địa chỉ số nhà vào đây."
            defaultValue={item?.description}
          />
        </label>
      </fieldset>

      <fieldset>
        <legend>Bước 2 · Khu vực & Vị trí xấp xỉ</legend>
        <div className="listing-grid-two">
          <label>
            Cơ sở
            <select
              name="campus_id"
              aria-label="Cơ sở"
              required
              defaultValue={item?.campus_id ?? ""}
            >
              <option value="" disabled>
                Chọn cơ sở
              </option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Khu vực
            <input
              name="area"
              required
              minLength={2}
              maxLength={120}
              placeholder="Ví dụ: khu Phú Lợi"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
          </label>
        </div>

        <div className="preset-box">
          <span className="preset-title">
            <MapPin size={15} aria-hidden="true" /> Chọn nhanh khu vực quanh TDMU (tự điền tọa độ giúp bạn):
          </span>
          <div className="preset-chips">
            {areaQuickPicks.map((pick) => {
              const selected = lat === pick.lat && lng === pick.lng;
              return (
                <button
                  key={pick.label}
                  type="button"
                  className={`preset-chip ${selected ? "is-selected" : ""}`}
                  onClick={() => {
                    setLat(pick.lat);
                    setLng(pick.lng);
                    if (!area.trim() || areaQuickPicks.some((p) => p.area === area)) {
                      setArea(pick.area);
                    }
                  }}
                >
                  {pick.label}
                </button>
              );
            })}
          </div>
        </div>

        <p>
          Chỉ nhập tọa độ chung của khu vực, không nhập địa chỉ chính xác hay vị trí cửa phòng.
        </p>
        <div className="listing-grid-two">
          <label>
            Vĩ độ gần đúng
            <input
              name="approx_lat"
              required
              type="number"
              min={-90}
              max={90}
              step="0.01"
              placeholder="10.99"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
            />
          </label>
          <label>
            Kinh độ gần đúng
            <input
              name="approx_lng"
              required
              type="number"
              min={-180}
              max={180}
              step="0.01"
              placeholder="106.66"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
            />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Bước 3 · Chi phí (VND)</legend>
        <p>
          Điền 0 nếu chắc chắn miễn phí. Để trống nếu chưa biết. Đừng ghi số điện thoại hay địa chỉ
          chi tiết trong mô tả.
        </p>
        <div className="listing-grid-two">
          {money.map(([key, title, required]) => {
            const raw = costs[key];
            const num = parseOpt(raw);
            return (
              <label key={key}>
                {title}
                <input
                  required={required}
                  type="number"
                  min={required ? 1 : 0}
                  step="1"
                  name={key}
                  value={raw}
                  onChange={(e) => setCosts((old) => ({ ...old, [key]: e.target.value }))}
                  placeholder={required ? "Ví dụ: 2000000" : "Để trống nếu chưa rõ"}
                />
                {num !== null && <small className="money-hint">= {vnd(num)}</small>}
              </label>
            );
          })}
        </div>
        {previewCost && (
          <div className="invoice-preview">
            <span className="preset-title">
              <Sparkles size={15} aria-hidden="true" /> Xem trước chi phí hiển thị cho sinh viên:
            </span>
            <div className="invoice-preview-row">
              <span>Mỗi tháng ước tính (1 người)</span>
              <strong>{vnd(previewCost.monthly)}</strong>
            </div>
            <div className="invoice-preview-row">
              <span>Tiền chuẩn bị khi dọn vào</span>
              <strong>{vnd(previewCost.moveIn)}</strong>
            </div>
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Bước 4 · Tiện nghi & Ảnh phòng</legend>
        <div className="search-amenities">
          {amenityKeys.map((key) => (
            <label className="listing-check" key={key}>
              <input
                type="checkbox"
                name="amenities"
                value={key}
                defaultChecked={item?.amenities.includes(key)}
              />
              {amenities[key]}
            </label>
          ))}
        </div>
        {photos}
        <label>
          Chọn ảnh phòng
          <input
            name="photos"
            type="file"
            disabled={!photosEnabled}
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoSelect}
          />
        </label>
        {fileWarning && <p className="listing-error">{fileWarning}</p>}
        {previews.length > 0 && (
          <div className="photo-preview-grid" aria-label="Xem trước ảnh vừa chọn">
            {previews.map((p) => (
              <div className="photo-preview-card" key={p.url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.name} />
                <span>
                  {p.name} ({p.sizeMb} MB)
                </span>
              </div>
            ))}
          </div>
        )}
        <p>
          Tối đa 3 ảnh, mỗi ảnh 2 MB và mỗi lượt gửi tối đa 3,5 MB. Chỉ dùng ảnh bạn có quyền đăng;
          ảnh chờ duyệt không công khai.
        </p>
        {!photosEnabled && (
          <p>Kho ảnh chưa bật trên môi trường này. Bạn vẫn có thể lưu tin không kèm ảnh.</p>
        )}
      </fieldset>

      <label className="listing-check">
        <input name="is_demo" type="checkbox" defaultChecked={item?.is_demo} /> Đây là tin mẫu,
        không phải phòng thật
      </label>
      <Feedback state={state} />
      <Button disabled={pending || campuses.length === 0}>
        {pending ? "Đang lưu…" : "Lưu và gửi duyệt"}
      </Button>
    </form>
  );
}

export function AvailabilityForm({ item }: { item: ManagedListing }) {
  const [state, action, pending] = useActionState(setAvailability.bind(null, item.id), empty);
  return (
    <form className="listing-inline" action={action}>
      <select
        name="availability"
        aria-label={`Tình trạng của ${item.title}`}
        defaultValue={item.availability}
      >
        <option value="available">Còn phòng</option>
        <option value="rented">Đã thuê</option>
      </select>
      <Button variant="outline" disabled={pending}>
        {pending ? "Đang lưu…" : "Cập nhật tình trạng"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

export function ReviewForm({ item }: { item: ManagedListing }) {
  const [state, action, pending] = useActionState(review.bind(null, item.id), empty);
  const [note, setNote] = useState("");
  if (!["pending", "approved"].includes(item.review_status)) return null;
  return (
    <form className="listing-form listing-review" action={action}>
      <label>
        Lý do nội bộ
        <textarea
          name="note"
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Bắt buộc nếu từ chối hoặc ẩn tin"
        />
      </label>
      <div className="preset-chips" aria-label="Gợi ý lý do nhanh">
        {reviewReasonPresets.map((preset) => (
          <button
            key={preset}
            type="button"
            className="preset-chip"
            onClick={() => setNote(preset)}
          >
            {preset}
          </button>
        ))}
      </div>
      <Feedback state={state} />
      <div className="listing-inline">
        {item.review_status === "pending" ? (
          <>
            <Button name="decision" value="approved" disabled={pending}>
              Duyệt tin
            </Button>
            <Button variant="outline" name="decision" value="rejected" disabled={pending}>
              Từ chối
            </Button>
          </>
        ) : (
          <Button variant="outline" name="decision" value="hidden" disabled={pending}>
            Ẩn tin
          </Button>
        )}
      </div>
    </form>
  );
}

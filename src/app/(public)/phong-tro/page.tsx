import Link from "next/link";
import { Button } from "@/components/ui/button";
import { House, SlidersHorizontal, Sparkles } from "lucide-react";
import { campusOptions } from "@/features/listings/data";
import { RoomCard } from "@/features/listings/presentation";
import { searchRooms } from "@/features/search/data";
import { amenities, amenityKeys, filterLink, parseFilters, radii } from "@/features/search/filters";
import { ApproximateMap } from "@/features/search/map";
import { publicMetadata } from "@/lib/seo";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return publicMetadata({
    path: "/phong-tro",
    title: "Tìm phòng trọ gần TDMU",
    description:
      "Lọc phòng còn trống theo khu vực, giá thuê, tiện nghi và khoảng cách xấp xỉ đến cơ sở.",
    indexable: Object.keys(await searchParams).length === 0,
  });
}

export const dynamic = "force-dynamic";

const budgetPresets = [
  { label: "≤ 1,5 triệu", value: 1500000 },
  { label: "≤ 2 triệu", value: 2000000 },
  { label: "≤ 2,5 triệu", value: 2500000 },
  { label: "≤ 3 triệu", value: 3000000 },
] as const;

const areaPresets = ["Phú Hòa", "Phú Lợi", "Hiệp Thành", "Chánh Nghĩa"] as const;

export default async function Listings({ searchParams }: { searchParams: SearchParams }) {
  const f = parseFilters(await searchParams);
  const [result, campuses] = await Promise.all([searchRooms(f), campusOptions()]);
  const items = result?.items;
  const url = filterLink(f);
  const reset = filterLink(parseFilters({}), { onlyVacant: f.onlyVacant });
  const filtered = !!(
    f.q ||
    f.area ||
    f.campus ||
    f.maxRent !== null ||
    f.radiusKm ||
    f.facilities.length
  );

  return (
    <section className="subpage listing-stack">
      <div className="student-trail">
        <Link href="/" className="back">
          ← Trang chủ
        </Link>
        <Link href="/tai-khoan" className="back">
          Góc sinh viên →
        </Link>
      </div>

      <div className="listing-heading">
        <div>
          <div className="eyebrow">Quanh trường TDMU</div>
          <h1>{f.onlyVacant ? "Phòng còn trống" : "Tìm phòng trọ"}</h1>
          <p>
            Tìm theo khu vực, giá thuê, tiện nghi và khoảng cách xấp xỉ đến cơ sở. Bấm nút So sánh
            trên mỗi phòng để đặt tối đa 3 phòng cạnh nhau.
          </p>
        </div>
      </div>

      <nav className="student-tabs" aria-label="Trạng thái phòng">
        <Link
          href={filterLink(f, { onlyVacant: true, page: 1 })}
          aria-current={f.onlyVacant ? "page" : undefined}
        >
          Còn phòng
        </Link>
        <Link
          href={filterLink(f, { onlyVacant: false, page: 1 })}
          aria-current={!f.onlyVacant ? "page" : undefined}
        >
          Tất cả phòng
        </Link>
      </nav>

      <div className="preset-box" aria-label="Chọn nhanh một chạm">
        <div className="preset-title">
          <Sparkles size={15} aria-hidden="true" />
          <span>Chọn nhanh không cần gõ:</span>
        </div>
        <div className="preset-chips">
          {budgetPresets.map((b) => {
            const active = f.maxRent === b.value;
            return (
              <Link
                key={b.value}
                href={filterLink(f, { maxRent: active ? null : b.value, page: 1 })}
                className={`preset-chip ${active ? "is-selected" : ""}`}
              >
                {b.label}
              </Link>
            );
          })}
          {areaPresets.map((area) => {
            const active = f.area.toLowerCase() === area.toLowerCase();
            return (
              <Link
                key={area}
                href={filterLink(f, { area: active ? "" : area, page: 1 })}
                className={`preset-chip ${active ? "is-selected" : ""}`}
              >
                {area}
              </Link>
            );
          })}
        </div>
      </div>

      <form action="/phong-tro" method="get" className="listing-surface listing-form search-filters">
        {f.onlyVacant && <input type="hidden" name="trang-thai" value="con-trong" />}
        {f.mode === "map" && <input type="hidden" name="xem" value="ban-do" />}
        <div className="preset-title">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Bộ lọc chi tiết</span>
        </div>
        <div className="listing-grid-two">
          <label>
            Từ khóa
            <input
              name="q"
              defaultValue={f.q}
              maxLength={80}
              placeholder="Ví dụ: phong co gac"
            />
          </label>
          <label>
            Khu vực
            <input
              name="khu-vuc"
              defaultValue={f.area}
              maxLength={60}
              placeholder="Ví dụ: Phú Lợi"
            />
          </label>
          <label>
            Tiền thuê tối đa (₫/tháng)
            <input
              type="number"
              min="0"
              max="999999999"
              step="1"
              name="gia-toi-da"
              defaultValue={f.maxRent ?? ""}
              placeholder="Chưa chọn mức giá"
            />
          </label>
          <label>
            Cơ sở
            <select name="co-so" defaultValue={f.campus ?? ""}>
              <option value="">Tất cả cơ sở</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Bán kính xấp xỉ
            <select name="ban-kinh" defaultValue={f.radiusKm ?? ""}>
              <option value="">Không giới hạn</option>
              {radii.map((km) => (
                <option key={km} value={km}>
                  Trong {km} km
                </option>
              ))}
            </select>
          </label>
          <label>
            Sắp xếp
            <select name="xep" defaultValue={f.sort}>
              <option value="moi">Xác nhận gần nhất</option>
              <option value="gia-tang">Tiền thuê thấp trước</option>
              <option value="gan-nhat">Gần cơ sở trước</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend>Tiện nghi</legend>
          <div className="search-amenities">
            {amenityKeys.map((a) => (
              <label key={a} className="listing-check">
                <input
                  type="checkbox"
                  name="tien-nghi"
                  value={a}
                  defaultChecked={f.facilities.includes(a)}
                />
                {amenities[a]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="listing-inline">
          <Button type="submit">Áp dụng</Button>
          {(filtered || f.sort !== "moi") && (
            <Link href={reset} className="back">
              Bỏ lọc
            </Link>
          )}
        </div>
        <small>
          Giá lọc chỉ là tiền thuê, chưa gồm phí. Bán kính tính từ mốc cơ sở gắn với tin, theo đường
          chim bay.
        </small>
      </form>

      <div className="toolbar-row">
        <nav className="student-tabs" aria-label="Cách hiển thị">
          <Link
            href={filterLink(f, { mode: "list" })}
            aria-current={f.mode === "list" ? "page" : undefined}
          >
            Danh sách
          </Link>
          <Link
            href={filterLink(f, { mode: "map" })}
            aria-current={f.mode === "map" ? "page" : undefined}
          >
            Bản đồ xấp xỉ
          </Link>
        </nav>
        {items && (
          <small>
            Đang hiển thị {items.length} phòng · Trang {f.page}
          </small>
        )}
      </div>

      {items?.length && f.mode === "map" ? (
        <ApproximateMap items={items} campuses={campuses} url={url} />
      ) : null}

      {!items ? (
        <div className="empty">
          <h2>Chưa tải được tin phòng</h2>
          <p>Vui lòng thử lại sau. Không có kết quả giả thay thế.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty">
          <House size={36} aria-hidden="true" />
          <h2>
            {filtered
              ? "Không có phòng khớp bộ lọc"
              : f.onlyVacant
                ? "Chưa có tin còn phòng"
                : "Chưa có tin phòng được duyệt"}
          </h2>
          <p>Thử xóa bớt bộ lọc hoặc chọn mức giá cao hơn để xem thêm phòng phù hợp.</p>
          <Link href={reset} className="back">
            Về trang đầu hoặc bỏ lọc
          </Link>
        </div>
      ) : (
        <div className="room-grid">
          {items.map((item) => (
            <RoomCard
              item={item}
              key={item.id}
              distanceMeters={item.distance_m}
              backUrl={url}
            />
          ))}
        </div>
      )}

      {result && (f.page > 1 || result.hasNext) && (
        <nav className="listing-inline" aria-label="Phân trang">
          {f.page > 1 && (
            <Link href={filterLink(f, { page: f.page - 1 })} className="back">
              ← Trang trước
            </Link>
          )}
          <span>Trang {f.page}</span>
          {result.hasNext && (
            <Link href={filterLink(f, { page: f.page + 1 })} className="back">
              Trang sau →
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}

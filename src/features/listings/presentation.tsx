import Image from "next/image";
import Link from "next/link";
import { Camera, MapPin } from "lucide-react";
import { estimate, usage, vnd } from "./costs";
import { amenities, distanceLabel } from "@/features/search/filters";
import { photoUrl } from "./photo-url";
import type { Listing, ManagedListing } from "./data";
import { CompareButton } from "@/features/compare/compare-ui";

export const reviewNames = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  hidden: "Đã ẩn",
};

export const roomNames = { available: "Còn phòng", rented: "Đã thuê" };

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}

export function Badges({
  item,
  review,
}: {
  item: Listing;
  review?: ManagedListing["review_status"];
}) {
  return (
    <div className="listing-badges">
      {item.is_demo && <span className="listing-badge sample">Dữ liệu mẫu</span>}
      <span className={`listing-badge ${item.availability === "rented" ? "quiet" : ""}`}>
        {roomNames[item.availability]}
      </span>
      {review && (
        <span className={`listing-badge badge-${review}`}>{reviewNames[review]}</span>
      )}
    </div>
  );
}

export function Photo({
  item,
  photo,
  index = 0,
}: {
  item: Listing;
  photo?: string;
  index?: number;
}) {
  return photo ? (
    <Image
      unoptimized
      width={768}
      height={512}
      className="listing-photo"
      src={photoUrl(item.slug, photo)}
      alt={`Ảnh phòng ${index + 1}: ${item.title}`}
    />
  ) : (
    <div className="listing-photo listing-photo-empty">
      <Camera size={25} aria-hidden="true" /> Chưa có ảnh
    </div>
  );
}

export function Costs({ item }: { item: Listing }) {
  const cost = estimate(item);
  const each = (value: number | null, suffix = "") =>
    value === null ? "Chưa rõ" : vnd(value) + suffix;
  return (
    <div className="listing-cost">
      <div className="listing-grid-two">
        <div className="listing-total">
          <span>Mỗi tháng ước tính</span>
          <strong>{vnd(cost.monthly)}</strong>
          <small>
            {cost.monthlyMissing.length
              ? "Chưa gồm " + cost.monthlyMissing.join(", ")
              : "Đã gồm các khoản định kỳ bên dưới"}
          </small>
        </div>
        <div className="listing-total">
          <span>Tiền chuẩn bị khi vào</span>
          <strong>{vnd(cost.moveIn)}</strong>
          <small>
            Giả định trả trước 1 tháng thuê
            {cost.moveInMissing.length
              ? "; chưa gồm " + cost.moveInMissing.join(", ")
              : ""}
            .
          </small>
        </div>
      </div>
      <dl className="listing-fees">
        <div>
          <dt>Tiền thuê</dt>
          <dd>{each(item.rent_vnd, "/tháng")}</dd>
        </div>
        <div>
          <dt>Tiền cọc</dt>
          <dd>{each(item.deposit_vnd)}</dd>
        </div>
        <div>
          <dt>Phí định kỳ</dt>
          <dd>{each(item.recurring_vnd, "/tháng")}</dd>
        </div>
        <div>
          <dt>Phí một lần</dt>
          <dd>{each(item.one_time_vnd)}</dd>
        </div>
        <div>
          <dt>Điện</dt>
          <dd>{each(item.electricity_unit_vnd, "/kWh")}</dd>
        </div>
        <div>
          <dt>Nước</dt>
          <dd>{each(item.water_unit_vnd, "/m³")}</dd>
        </div>
      </dl>
      <p>
        Ước tính cho {usage.renters} người, {usage.electricity} kWh điện và {usage.water} m³
        nước/tháng nếu đã có đơn giá. Không cộng tiền cọc vào chi phí tháng.
      </p>
    </div>
  );
}

export function toCompareItem(item: Listing) {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    area: item.area,
    rent_vnd: item.rent_vnd,
    deposit_vnd: item.deposit_vnd,
    recurring_vnd: item.recurring_vnd,
    one_time_vnd: item.one_time_vnd,
    electricity_unit_vnd: item.electricity_unit_vnd,
    water_unit_vnd: item.water_unit_vnd,
    amenities: item.amenities ?? [],
    availability: item.availability,
    is_demo: item.is_demo,
  };
}

export function RoomCard({
  item,
  distanceMeters,
  backUrl,
}: {
  item: Listing;
  distanceMeters?: number;
  backUrl?: string;
}) {
  const href =
    `/phong-tro/${item.slug}` +
    (backUrl ? `?quay-ve=${encodeURIComponent(backUrl)}` : "");
  const est = estimate(item);
  return (
    <article className="room-card">
      <Photo item={item} photo={item.photo_ids[0]} />
      <div className="room-card-body">
        <Badges item={item} />
        <h2>
          <Link href={href}>{item.title}</Link>
        </h2>
        <p className="listing-inline">
          <MapPin size={15} aria-hidden="true" /> {item.area}
        </p>
        <div className="room-card-prices">
          <div>
            <span>Tiền thuê/tháng</span>
            <strong>{vnd(item.rent_vnd)}</strong>
          </div>
          <div>
            <span>Ước tính/tháng</span>
            <strong>{vnd(est.monthly)}</strong>
          </div>
        </div>
        {distanceMeters !== undefined && (
          <p>{distanceLabel(distanceMeters)} theo đường chim bay đến cơ sở</p>
        )}
        {!!item.amenities?.length && (
          <div className="search-badges">
            {item.amenities.map((key) => (
              <span key={key}>{amenities[key]}</span>
            ))}
          </div>
        )}
        <small>Xác nhận {dateLabel(item.confirmed_at)}</small>
        <div className="room-card-footer">
          <Link href={href} className="back" aria-label={`Xem phòng: ${item.title}`}>
            Xem chi tiết →
          </Link>
          <CompareButton item={toCompareItem(item)} />
        </div>
      </div>
    </article>
  );
}

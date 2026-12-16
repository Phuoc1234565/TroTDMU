import { cache } from "react";
import { publicMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { campusOptions, currentRole, photoUrl, visibleListing } from "@/features/listings/data";
import { Badges, Costs, dateLabel, Photo, toCompareItem } from "@/features/listings/presentation";
import { CostSimulator } from "@/features/listings/cost-simulator";
import { slugPattern } from "@/features/listings/validation";
import { RoomGallery } from "@/features/search/gallery";
import { amenities } from "@/features/search/filters";
import { Favorite, ContactReveal, Report } from "@/features/interactions/forms";
import { CompareButton } from "@/features/compare/compare-ui";

export const dynamic = "force-dynamic";
const lookup = cache(visibleListing);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = slug.length <= 140 && slugPattern.test(slug) ? await lookup(slug) : null;
  if (!item) return { title: "Không tìm thấy phòng", robots: { index: false, follow: false } };
  return publicMetadata({
    path: "/phong-tro/" + item.slug,
    title: item.title,
    description: item.is_demo
      ? "Tin phòng minh họa cho dự án TrọTDMU, không phải lời chào thuê."
      : "Xem tiền thuê, tiền cọc, chi phí điện nước và tình trạng xác nhận của phòng trên TrọTDMU.",
    indexable: !item.is_demo,
  });
}

export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  if (slug.length > 140 || !slugPattern.test(slug)) notFound();
  const item = await lookup(slug);
  if (!item) notFound();
  const [campuses, account] = await Promise.all([campusOptions(), currentRole()]);
  const campus = campuses.find((c) => c.id === item.campus_id);
  const favorite = await account?.client
    .from("room_favorites")
    .select("listing_id")
    .eq("user_id", account.user.id)
    .eq("listing_id", item.id)
    .maybeSingle();
  const returnTo = (await searchParams)["quay-ve"];
  const back =
    typeof returnTo === "string" &&
    returnTo.length <= 1200 &&
    /^\/phong-tro(?:\?[\w%&=+.-]*)?$/.test(returnTo)
      ? returnTo
      : "/phong-tro";

  return (
    <section className="subpage listing-stack listing-detail">
      <div className="student-trail">
        <Link href={back} className="back">
          ← Danh sách phòng trọ
        </Link>
        <Link href="/tai-khoan" className="back">
          Góc sinh viên →
        </Link>
      </div>

      <div className="listing-heading">
        <div>
          <Badges item={item} />
          <h1>{item.title}</h1>
          <p>
            {item.area}
            {campus ? ` · ${campus.name}` : ""}
          </p>
          <p>
            Xác nhận {dateLabel(item.confirmed_at)} · Hết hạn {dateLabel(item.expires_at)}
          </p>
        </div>
        <CompareButton item={toCompareItem(item)} />
      </div>

      {item.is_demo && (
        <p className="listing-notice is-warn">
          Ảnh và giá nếu có chỉ để minh họa, không phải lời chào thuê.
        </p>
      )}

      {item.photo_ids.length ? (
        <RoomGallery
          images={item.photo_ids.map((id) => photoUrl(item.slug, id))}
          title={item.title}
        />
      ) : (
        <Photo item={item} />
      )}

      {!!item.amenities?.length && (
        <section className="listing-surface">
          <h2>Tiện nghi</h2>
          <div className="search-badges">
            {item.amenities.map((key) => (
              <span key={key}>{amenities[key]}</span>
            ))}
          </div>
        </section>
      )}

      <section className="listing-surface listing-stack">
        <h2>Chi phí phòng</h2>
        <Costs item={item} />
        <CostSimulator
          item={{
            rent_vnd: item.rent_vnd,
            deposit_vnd: item.deposit_vnd,
            recurring_vnd: item.recurring_vnd,
            one_time_vnd: item.one_time_vnd,
            electricity_unit_vnd: item.electricity_unit_vnd,
            water_unit_vnd: item.water_unit_vnd,
          }}
        />
      </section>

      <section className="listing-surface listing-stack">
        <h2>Về phòng này</h2>
        <p className="listing-description">{item.description}</p>
      </section>

      <section className="listing-surface listing-stack">
        <h2>Lưu và liên hệ</h2>
        {account ? (
          <>
            <div className="listing-inline">
              <Favorite id={item.id} slug={item.slug} initial={!!favorite?.data} />
              <Link href="/da-luu" className="back">
                Xem phòng đã lưu →
              </Link>
            </div>
            {!item.is_demo && item.availability === "available" && (
              <ContactReveal slug={item.slug} />
            )}
            <Report slug={item.slug} />
          </>
        ) : (
          <p>
            <Link
              className="back"
              href={"/dang-nhap?next=" + encodeURIComponent("/phong-tro/" + item.slug)}
            >
              Đăng nhập
            </Link>{" "}
            để lưu hoặc báo cáo tin
            {!item.is_demo && item.availability === "available"
              ? ", và xem số liên hệ nếu chủ trọ đã mở"
              : ""}
            .
          </p>
        )}
      </section>
    </section>
  );
}

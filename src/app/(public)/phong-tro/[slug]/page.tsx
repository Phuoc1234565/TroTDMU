import Link from "next/link";
import { notFound } from "next/navigation";
import { campusOptions, visibleListing } from "@/features/listings/data";
import { Badges, Costs, dateLabel, Photo } from "@/features/listings/presentation";
import { slugPattern } from "@/features/listings/validation";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = slug.length <= 140 && slugPattern.test(slug) ? await visibleListing(slug) : null;
  return { title: item?.title ?? "Không tìm thấy phòng", robots: { index: false, follow: false } };
}
export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug.length > 140 || !slugPattern.test(slug)) notFound();
  const item = await visibleListing(slug);
  if (!item) notFound();
  const campus = (await campusOptions()).find((c) => c.id === item.campus_id);
  return <section className="subpage listing-stack listing-detail">
    <div className="student-trail"><Link href="/phong-tro" className="back">← Danh sách phòng trọ</Link><Link href="/tai-khoan" className="back">Góc sinh viên →</Link></div>
    <div className="listing-heading"><div><Badges item={item}/><h1>{item.title}</h1><p>{item.area}{campus ? ` · ${campus.name}` : ""}</p>
      <p>Xác nhận {dateLabel(item.confirmed_at)} · Hết hạn {dateLabel(item.expires_at)}</p></div></div>
    {item.is_demo && <p className="listing-notice">Ảnh và giá nếu có chỉ để minh họa, không phải lời chào thuê.</p>}
    {item.photo_ids.length ? <div className="listing-photos">{item.photo_ids.map((id,index) => <Photo item={item} photo={id} index={index} key={id}/>)}</div> : <Photo item={item}/>}
    <section className="listing-surface listing-stack"><h2>Chi phí phòng</h2><Costs item={item}/></section>
    <section className="listing-surface listing-stack"><h2>Về phòng này</h2><p className="listing-description">{item.description}</p></section>
  </section>;
}

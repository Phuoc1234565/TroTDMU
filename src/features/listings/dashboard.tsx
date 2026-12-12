import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { Account } from "@/features/auth/account";
import { campusOptions, currentRole, managedFields, photoBucket, type ManagedListing } from "./data";
import { AvailabilityForm, ListingForm, ReviewForm } from "./forms";
import { Badges, Costs, dateLabel, Photo, reviewNames } from "./presentation";
import { photoId } from "./validation";
import { vnd } from "./costs";
import { ContactManage } from "@/features/interactions/forms";

type Query = Promise<{ notice?: string }>;
export async function Landlord({ searchParams }: { searchParams: Query }) {
  const account = await currentRole();
  if (account?.role !== "landlord") return <Account area="/chu-tro"/>;
  const { notice } = await searchParams;
  const q = await account.client.from("listings").select(managedFields).eq("owner_id", account.user.id).order("confirmed_at", { ascending: false });
  const items = (q.data ?? []) as unknown as ManagedListing[];
  return <div className="listing-stack">
    <div className="listing-heading"><div><div className="eyebrow">Góc chủ trọ</div><h1>Khu chủ trọ</h1><p>Quản lý ảnh, chi phí và tình trạng phòng của bạn.</p></div><Link className="button button-primary" href="/chu-tro/dang-tin">+ Đăng tin mới</Link></div>
    {notice === "da-luu" && <div className="listing-notice" role="status">Đã lưu. Tin đang chờ quản trị viên duyệt.</div>}
    {q.error ? <p role="alert">Chưa tải được danh sách tin.</p> : !items.length ? <div className="empty"><h2>Bạn chưa đăng tin</h2><p>Bắt đầu với thông tin phòng và chi phí để sinh viên dễ cân nhắc.</p></div> :
    <div className="listing-stack">{items.map((item) => <article className="listing-surface listing-managed" key={item.id}>
      <Photo item={item} photo={item.photo_ids[0]}/>
      <div><Badges item={item} review={item.review_status}/><h2>{item.title}</h2><p>{item.area} · {vnd(item.rent_vnd)}/tháng</p>
      <p>Xác nhận {dateLabel(item.confirmed_at)} · Hết hạn {dateLabel(item.expires_at)}</p>
      <div className="listing-inline"><Link className="back" href={`/chu-tro/${item.id}`}>Sửa tin</Link>{item.review_status === "approved" && new Date(item.expires_at) > new Date() && <Link className="back" href={`/phong-tro/${item.slug}`}>Xem tin công khai</Link>}</div>
      {new Date(item.expires_at) <= new Date() && <p className="listing-notice">Tin hết hạn hiển thị. Chọn tình trạng và bấm Cập nhật tình trạng để xác nhận lại.</p>}
      <AvailabilityForm item={item}/></div>
    </article>)}</div>}
    <Link href="/tai-khoan" className="back">← Tài khoản của tôi</Link>
  </div>;
}

export async function EditListing({ id, searchParams }: { id?: string; searchParams?: Query }) {
  const account = await currentRole();
  if (!account) redirect("/dang-nhap?next=%2Fchu-tro");
  if (account.role !== "landlord") return <Account area="/chu-tro"/>;
  let item: ManagedListing | undefined;
  if (id) {
    if (!photoId.safeParse(id).success) notFound();
    const q = await account.client.from("listings").select(managedFields).eq("id", id).eq("owner_id", account.user.id).maybeSingle();
    if (q.error || !q.data) notFound();
    item = q.data as unknown as ManagedListing;
  }
  const campuses = await campusOptions();
  const query = await searchParams;
  const photos = item && item.photo_ids.length > 0 ? <div className="listing-photos">{item.photo_ids.map((photo, index) => <div key={photo}>
    <Photo item={item} photo={photo} index={index}/>
    <label className="listing-check"><input type="checkbox" name="removePhoto" value={photo}/> Bỏ ảnh {index + 1}</label>
  </div>)}</div> : undefined;
  return <div className="listing-stack listing-editor">
    <Link className="back" href="/chu-tro">← Về tin của tôi</Link>
    <div className="listing-heading"><div><div className="eyebrow">Tin phòng trọ</div><h1>{item ? "Sửa tin phòng" : "Đăng tin phòng mới"}</h1><p>Tin mới và mọi lần sửa nội dung đều cần duyệt trước khi công khai.</p></div></div>
    {!campuses.length && <p className="listing-notice" role="alert">Chưa có cơ sở để chọn. Thêm dữ liệu cơ sở trước khi đăng tin.</p>}
    {query?.notice === "anh-loi" && <p className="listing-notice" role="alert">Tin đã lưu ở trạng thái chờ, nhưng ảnh chưa tải xong. Hãy chọn lại ảnh rồi lưu.</p>}
    <ListingForm item={item} campuses={campuses} photos={photos} photosEnabled={Boolean(photoBucket())}/>
    {item && <ContactManage id={item.id}/>}
  </div>;
}

export async function Moderation({ searchParams }: { searchParams: Query }) {
  const account = await currentRole();
  if (account?.role !== "admin") return <Account area="/admin"/>;
  const { notice } = await searchParams;
  const [q, e] = await Promise.all([
    account.client.from("listings").select(managedFields).order("confirmed_at", { ascending: false }).limit(100),
    account.client.from("moderation_events").select("listing_id,new_status,reason,created_at").order("created_at", { ascending: false }).limit(100),
  ]);
  const byPriority = { pending: 0, approved: 1, rejected: 2, hidden: 3 };
  const items = ((q.data ?? []) as unknown as ManagedListing[]).sort((a,b) => byPriority[a.review_status] - byPriority[b.review_status]);
  return <div className="listing-stack">
    <div className="listing-heading"><div><div className="eyebrow">Kiểm duyệt nội dung</div><h1>Khu quản trị</h1><p>Kiểm tra nội dung, ảnh và chi phí. Duyệt tin không đồng nghĩa xác minh phòng thật.</p></div><span className="listing-badge sample">{items.filter((x) => x.review_status === "pending").length} tin đang chờ</span></div>
    <div className="listing-inline"><Link className="back" href="/admin/nguoi-thue">Quản lý hợp đồng và hóa đơn →</Link><Link className="back" href="/admin/bao-cao">Xử lý báo cáo tin →</Link></div>
    {notice === "da-duyet" && <p className="listing-notice" role="status">Đã lưu quyết định và nhật ký duyệt.</p>}
    {q.error ? <p role="alert">Chưa tải được tin quản trị.</p> : !items.length ? <div className="empty"><h2>Chưa có tin để duyệt</h2></div> :
      items.map((item) => { const event = e.data?.find((entry) => entry.listing_id === item.id); return <article className="listing-surface listing-stack" key={item.id}>
        <Badges item={item} review={item.review_status}/><h2>{item.title}</h2><p>{item.area} · {vnd(item.rent_vnd)}/tháng</p>
        <div className="listing-description">{item.description}</div>
        {item.photo_ids.length > 0 && <div className="listing-photos">{item.photo_ids.map((id, index) => <Photo key={id} item={item} photo={id} index={index}/>)}</div>}
        <details><summary>Xem chi phí và nhật ký gần nhất</summary><Costs item={item}/>{event && <p>{reviewNames[event.new_status as keyof typeof reviewNames]} · {dateLabel(event.created_at)}{event.reason ? ` · ${event.reason}` : ""}</p>}</details>
        <ReviewForm item={item}/>
      </article>; })}
    <Link href="/tai-khoan" className="back">← Tài khoản của tôi</Link>
  </div>;
}

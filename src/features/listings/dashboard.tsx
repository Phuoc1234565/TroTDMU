import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { Account } from "@/features/auth/account";
import { RoleShell } from "@/components/role-shell";
import {
  campusOptions,
  currentRole,
  managedFields,
  photoBucket,
  serverNowMs,
  type ManagedListing,
} from "./data";
import { ListingForm } from "./forms";
import { LandlordList } from "./landlord-list";
import { AdminModerationList } from "./admin-moderation-list";
import { Photo } from "./presentation";
import { photoId } from "./validation";
import { ContactManage } from "@/features/interactions/forms";

type Query = Promise<{ notice?: string }>;

export async function Landlord({ searchParams }: { searchParams: Query }) {
  const account = await currentRole();
  if (account?.role !== "landlord") return <Account area="/chu-tro" />;
  const { notice } = await searchParams;
  const q = await account.client
    .from("listings")
    .select(managedFields)
    .eq("owner_id", account.user.id)
    .order("confirmed_at", { ascending: false });
  const items = (q.data ?? []) as unknown as ManagedListing[];
  const nowMs = serverNowMs();
  const publishedCount = items.filter(
    (x) => x.review_status === "approved" && new Date(x.expires_at).getTime() > nowMs,
  ).length;
  const pendingCount = items.filter((x) => x.review_status === "pending").length;
  const expiredCount = items.filter((x) => new Date(x.expires_at).getTime() <= nowMs).length;

  return (
    <RoleShell role="landlord" active="tin-cua-toi">
      <div className="listing-stack">
        <div className="listing-heading">
          <div>
            <div className="eyebrow">Góc chủ trọ</div>
            <h1>Khu chủ trọ</h1>
            <p>Quản lý ảnh, chi phí, số liên hệ và tình trạng phòng trống của bạn.</p>
          </div>
          <Link className="button button-primary" href="/chu-tro/dang-tin">
            + Đăng tin mới
          </Link>
        </div>

        <div className="kpi-grid" aria-label="Tóm tắt tin phòng của bạn">
          <div className="kpi-card">
            <span className="kpi-label">Tổng số tin</span>
            <strong className="kpi-value">{items.length}</strong>
          </div>
          <div className="kpi-card is-ok">
            <span className="kpi-label">Đang hiển thị</span>
            <strong className="kpi-value">{publishedCount}</strong>
          </div>
          <div className={`kpi-card ${pendingCount > 0 ? "is-highlight" : ""}`}>
            <span className="kpi-label">Đang chờ duyệt</span>
            <strong className="kpi-value">{pendingCount}</strong>
          </div>
          <div className={`kpi-card ${expiredCount > 0 ? "is-highlight" : ""}`}>
            <span className="kpi-label">Cần xác nhận lại</span>
            <strong className="kpi-value">{expiredCount}</strong>
          </div>
        </div>

        {notice === "da-luu" && (
          <div className="listing-notice" role="status">
            Đã lưu. Tin đang chờ quản trị viên duyệt.
          </div>
        )}

        {q.error ? (
          <p role="alert">Chưa tải được danh sách tin.</p>
        ) : !items.length ? (
          <div className="empty">
            <h2>Bạn chưa đăng tin</h2>
            <p>Bắt đầu với thông tin phòng và chi phí để sinh viên dễ cân nhắc.</p>
            <Link className="button button-primary" href="/chu-tro/dang-tin">
              Đăng tin đầu tiên
            </Link>
          </div>
        ) : (
          <LandlordList items={items} nowMs={nowMs} />
        )}

        <Link href="/tai-khoan" className="back">
          ← Tài khoản của tôi
        </Link>
      </div>
    </RoleShell>
  );
}

export async function EditListing({
  id,
  searchParams,
}: {
  id?: string;
  searchParams?: Query;
}) {
  const account = await currentRole();
  if (!account) redirect("/dang-nhap?next=%2Fchu-tro");
  if (account.role !== "landlord") return <Account area="/chu-tro" />;
  let item: ManagedListing | undefined;
  if (id) {
    if (!photoId.safeParse(id).success) notFound();
    const q = await account.client
      .from("listings")
      .select(managedFields)
      .eq("id", id)
      .eq("owner_id", account.user.id)
      .maybeSingle();
    if (q.error || !q.data) notFound();
    item = q.data as unknown as ManagedListing;
  }
  const campuses = await campusOptions();
  const query = await searchParams;
  const photos =
    item && item.photo_ids.length > 0 ? (
      <div className="listing-photos">
        {item.photo_ids.map((photo, index) => (
          <div key={photo}>
            <Photo item={item} photo={photo} index={index} />
            <label className="listing-check">
              <input type="checkbox" name="removePhoto" value={photo} /> Bỏ ảnh {index + 1}
            </label>
          </div>
        ))}
      </div>
    ) : undefined;

  return (
    <RoleShell role="landlord" active={id ? "tin-cua-toi" : "dang-tin"}>
      <div className="listing-stack listing-editor">
        <Link className="back" href="/chu-tro">
          ← Về tin của tôi
        </Link>
        <div className="listing-heading">
          <div>
            <div className="eyebrow">Tin phòng trọ</div>
            <h1>{item ? "Sửa tin phòng" : "Đăng tin phòng mới"}</h1>
            <p>Tin mới và mọi lần sửa nội dung đều cần duyệt trước khi công khai.</p>
          </div>
        </div>
        {!campuses.length && (
          <p className="listing-notice" role="alert">
            Chưa có cơ sở để chọn. Thêm dữ liệu cơ sở trước khi đăng tin.
          </p>
        )}
        {query?.notice === "anh-loi" && (
          <p className="listing-notice is-warn" role="alert">
            Tin đã lưu ở trạng thái chờ, nhưng ảnh chưa tải xong. Hãy chọn lại ảnh rồi lưu.
          </p>
        )}
        <ListingForm
          item={item}
          campuses={campuses}
          photos={photos}
          photosEnabled={Boolean(photoBucket())}
        />
        {item && <ContactManage id={item.id} />}
      </div>
    </RoleShell>
  );
}

export async function Moderation({ searchParams }: { searchParams: Query }) {
  const account = await currentRole();
  if (account?.role !== "admin") return <Account area="/admin" />;
  const { notice } = await searchParams;
  const [q, e] = await Promise.all([
    account.client
      .from("listings")
      .select(managedFields)
      .order("confirmed_at", { ascending: false })
      .limit(100),
    account.client
      .from("moderation_events")
      .select("listing_id,new_status,reason,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const byPriority = { pending: 0, approved: 1, rejected: 2, hidden: 3 };
  const items = ((q.data ?? []) as unknown as ManagedListing[]).sort(
    (a, b) => byPriority[a.review_status] - byPriority[b.review_status],
  );
  const pendingCount = items.filter((x) => x.review_status === "pending").length;
  const approvedCount = items.filter((x) => x.review_status === "approved").length;
  const inactiveCount = items.filter(
    (x) => x.review_status === "rejected" || x.review_status === "hidden",
  ).length;

  return (
    <RoleShell role="admin" active="duyet-tin">
      <div className="listing-stack">
        <div className="listing-heading">
          <div>
            <div className="eyebrow">Kiểm duyệt nội dung</div>
            <h1>Khu quản trị</h1>
            <p>Kiểm tra nội dung, ảnh và chi phí. Duyệt tin không đồng nghĩa xác minh phòng thật.</p>
          </div>
          <span className="listing-badge sample">{pendingCount} tin đang chờ</span>
        </div>

        <div className="kpi-grid" aria-label="Thống kê kiểm duyệt">
          <div className={`kpi-card ${pendingCount > 0 ? "is-highlight" : ""}`}>
            <span className="kpi-label">Chờ duyệt</span>
            <strong className="kpi-value">{pendingCount}</strong>
          </div>
          <div className="kpi-card is-ok">
            <span className="kpi-label">Đã duyệt</span>
            <strong className="kpi-value">{approvedCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Từ chối / Đã ẩn</span>
            <strong className="kpi-value">{inactiveCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Tổng tin đang theo dõi</span>
            <strong className="kpi-value">{items.length}</strong>
          </div>
        </div>

        <div className="listing-inline">
          <Link className="back" href="/admin/nguoi-thue">
            Quản lý hợp đồng và hóa đơn →
          </Link>
          <Link className="back" href="/admin/bao-cao">
            Xử lý báo cáo tin →
          </Link>
        </div>

        {notice === "da-duyet" && (
          <p className="listing-notice" role="status">
            Đã lưu quyết định và nhật ký duyệt.
          </p>
        )}

        {q.error ? (
          <p role="alert">Chưa tải được tin quản trị.</p>
        ) : !items.length ? (
          <div className="empty">
            <h2>Chưa có tin để duyệt</h2>
          </div>
        ) : (
          <AdminModerationList items={items} events={e.data ?? []} />
        )}

        <Link href="/tai-khoan" className="back">
          ← Tài khoản của tôi
        </Link>
      </div>
    </RoleShell>
  );
}

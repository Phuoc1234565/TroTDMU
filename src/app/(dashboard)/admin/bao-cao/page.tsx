import Link from "next/link";
import { notFound } from "next/navigation";
import { RoleShell } from "@/components/role-shell";
import { currentRole } from "@/features/listings/data";
import { dateLabel } from "@/features/listings/presentation";
import { ReportList, type ReportEntry } from "@/features/interactions/report-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Báo cáo tin", robots: { index: false, follow: false } };

const reasonLabels: Record<string, string> = {
  incorrect: "Thông tin không đúng",
  unavailable: "Phòng không còn trống",
  unsafe: "Nội dung đáng ngờ",
  other: "Lý do khác",
};

const statusLabels: Record<string, string> = {
  open: "Đang chờ",
  resolved: "Đã xử lý",
  dismissed: "Đã bác",
};

export default async function ReportsPage() {
  const acc = await currentRole();
  if (acc?.role !== "admin") notFound();
  const result = await acc.client
    .from("room_reports")
    .select("id,listing_id,reason,detail,status,created_at")
    .order("resolved_at", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(60);
  const ids = [...new Set((result.data ?? []).map((r) => r.listing_id))];
  const listings = ids.length
    ? await acc.client.from("listings").select("id,title").in("id", ids)
    : { data: [] };
  const titles = new Map((listings.data ?? []).map((l) => [l.id, l.title]));

  const entries: ReportEntry[] = (result.data ?? []).map((r) => ({
    id: r.id,
    listing_id: r.listing_id,
    title: titles.get(r.listing_id) ?? "Tin không còn khả dụng",
    reasonLabel: reasonLabels[r.reason] ?? r.reason,
    detail: r.detail,
    status: r.status as ReportEntry["status"],
    statusLabel: statusLabels[r.status] ?? r.status,
    dateText: dateLabel(r.created_at),
  }));

  const openCount = entries.filter((e) => e.status === "open").length;
  const resolvedCount = entries.filter((e) => e.status === "resolved").length;
  const dismissedCount = entries.filter((e) => e.status === "dismissed").length;

  return (
    <RoleShell role="admin" active="bao-cao">
      <section className="listing-stack">
        <Link href="/admin" className="back">
          ← Khu quản trị
        </Link>
        <div className="listing-heading">
          <div>
            <div className="eyebrow">Xử lý phản ánh</div>
            <h1>Báo cáo tin</h1>
            <p>
              Đánh dấu kết quả sau khi xem xét. Nếu cần ẩn tin, dùng thao tác riêng ở Khu quản trị.
            </p>
          </div>
          <span className="listing-badge sample">{openCount} đang chờ</span>
        </div>

        <div className="kpi-grid" aria-label="Thống kê báo cáo">
          <div className={`kpi-card ${openCount > 0 ? "is-highlight" : ""}`}>
            <span className="kpi-label">Đang chờ xử lý</span>
            <strong className="kpi-value">{openCount}</strong>
          </div>
          <div className="kpi-card is-ok">
            <span className="kpi-label">Đã xử lý</span>
            <strong className="kpi-value">{resolvedCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Đã bác</span>
            <strong className="kpi-value">{dismissedCount}</strong>
          </div>
        </div>

        {result.error ? (
          <p role="alert">Chưa tải được báo cáo.</p>
        ) : !entries.length ? (
          <div className="empty">
            <h2>Chưa có báo cáo</h2>
            <p>Khi sinh viên phản ánh tin sai sự thật hoặc hết phòng, báo cáo sẽ hiện tại đây.</p>
          </div>
        ) : (
          <ReportList items={entries} />
        )}
      </section>
    </RoleShell>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RoleShell } from "@/components/role-shell";
import { currentRole } from "@/features/listings/data";
import { dateLabel } from "@/features/listings/presentation";
import { vnd } from "@/features/listings/costs";
import { addTenancy, recordPaid } from "@/features/tenancy/actions";
import { rentalRecords } from "@/features/tenancy/data";
import { InvoiceForm } from "@/features/tenancy/invoice-form";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const actor = await currentRole();
  if (!actor || actor.role !== "admin") redirect("/admin");
  const { state } = await searchParams;
  const records = await rentalRecords();

  if (!records) {
    return (
      <RoleShell role="admin" active="nguoi-thue">
        <section className="student-note">
          <Link className="back" href="/admin">
            ← Quản trị
          </Link>
          <p>Chưa tải được dữ liệu người thuê.</p>
        </section>
      </RoleShell>
    );
  }

  const unpaid = records.invoices.filter((i) => !i.paid_on);
  const unpaidTotal = unpaid.reduce((sum, i) => sum + i.total_vnd, 0);

  return (
    <RoleShell role="admin" active="nguoi-thue">
      <section className="tenant-section">
        <Link className="back" href="/admin">
          ← Về trang quản trị
        </Link>
        <div className="listing-heading">
          <div>
            <div className="eyebrow">Quản lý lưu trú</div>
            <h1>Quản lý người thuê</h1>
            <p>
              Liên kết hợp đồng rồi ghi điện, nước và hóa đơn theo tháng. Trang này không xử lý
              thanh toán.
            </p>
          </div>
        </div>

        <div className="kpi-grid" aria-label="Tổng quan người thuê và hóa đơn">
          <div className="kpi-card">
            <span className="kpi-label">Hợp đồng đang quản lý</span>
            <strong className="kpi-value">{records.contracts.length}</strong>
          </div>
          <div className={`kpi-card ${unpaid.length > 0 ? "is-highlight" : "is-ok"}`}>
            <span className="kpi-label">Hóa đơn chưa thu</span>
            <strong className="kpi-value">{unpaid.length}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Tổng tiền chưa thu</span>
            <strong className="kpi-value">{vnd(unpaidTotal)}</strong>
          </div>
        </div>

        {state === "ok" && (
          <p className="listing-notice" role="status">
            Đã lưu.
          </p>
        )}
        {state === "invalid" && (
          <p className="student-note" role="alert">
            Kiểm tra mã, ngày và chỉ số. Chỉ số cuối không được nhỏ hơn đầu kỳ.
          </p>
        )}
        {state === "failed" && (
          <p className="student-note" role="alert">
            Không lưu được. Kiểm tra mã tài khoản, mã hợp đồng hoặc kỳ hóa đơn có bị trùng không.
          </p>
        )}

        <div className="student-bottom">
          <section className="student-note">
            <h2>Thêm hợp đồng</h2>
            <p>Lấy mã liên kết từ mục Hồ sơ của người thuê.</p>
            <form action={addTenancy} className="student-budget">
              <label>
                Mã liên kết người thuê
                <input required name="tenant_id" maxLength={36} placeholder="Ví dụ: a1b2c3d4-..." />
              </label>
              <div className="student-input-grid">
                <label>
                  Mã hợp đồng
                  <input required name="contract_code" maxLength={60} placeholder="Ví dụ: HD-101" />
                </label>
                <label>
                  Tên phòng
                  <input required name="room_label" maxLength={120} placeholder="Ví dụ: Phòng 101" />
                </label>
                <label>
                  Bắt đầu thuê
                  <input required name="starts_on" type="date" />
                </label>
                <label>
                  Kết thúc thuê (nếu có)
                  <input name="ends_on" type="date" />
                </label>
                <label>
                  Tiền thuê (₫)
                  <input required name="monthly_rent" type="number" min="0" max="100000000" step="1" />
                </label>
                <label>
                  Tiền cọc (₫)
                  <input required name="deposit" type="number" min="0" max="100000000" step="1" />
                </label>
              </div>
              <label>
                Điều khoản tóm tắt
                <textarea name="terms" rows={4} maxLength={4000} />
              </label>
              <Button type="submit">Lưu hợp đồng</Button>
            </form>
          </section>

          <section className="student-note">
            <h2>Lập hóa đơn tháng</h2>
            {!records.contracts.length ? (
              <p>Thêm hợp đồng trước khi lập hóa đơn.</p>
            ) : (
              <InvoiceForm contracts={records.contracts} />
            )}
          </section>
        </div>

        {records.invoices.length > 0 && (
          <section className="listing-stack" aria-label="Các hóa đơn đã lập">
            <h2>Danh sách hóa đơn đã lập ({records.invoices.length})</h2>
            <div className="tenant-record-grid">
              {records.invoices.map((item) => (
                <article className="student-note tenant-record" key={item.id}>
                  <div className="tenant-record-head">
                    <h2>
                      {records.contracts.find((c) => c.id === item.tenancy_id)?.room_label} ·{" "}
                      {item.period.slice(0, 7)} · {vnd(item.total_vnd)}
                    </h2>
                    <span
                      className={`listing-badge ${item.paid_on ? "badge-approved" : "badge-pending"}`}
                    >
                      {item.paid_on ? "Đã thu" : "Chưa thu"}
                    </span>
                  </div>
                  {item.paid_on ? (
                    <p>Đã thu ngày {dateLabel(item.paid_on)}</p>
                  ) : (
                    <form action={recordPaid} className="student-budget tenant-pay">
                      <input type="hidden" name="id" value={item.id} />
                      <label>
                        Ngày chủ trọ đã thu
                        <input type="date" name="paid_on" required />
                      </label>
                      <Button variant="outline" type="submit">
                        Ghi nhận đã thu
                      </Button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </section>
    </RoleShell>
  );
}

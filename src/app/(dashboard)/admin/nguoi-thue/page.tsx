import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { currentRole } from "@/features/listings/data";
import { dateLabel } from "@/features/listings/presentation";
import { vnd } from "@/features/listings/costs";
import { addTenancy, addTenantInvoice, recordPaid } from "@/features/tenancy/actions";
import { rentalRecords } from "@/features/tenancy/data";

const billFields = [
  ["rent", "Tiền phòng (₫)", 100000000], ["other_fees", "Phí khác (₫)", 100000000],
  ["electricity_start", "Điện đầu kỳ (kWh)", 10000000], ["electricity_end", "Điện cuối kỳ (kWh)", 10000000], ["electricity_rate", "Đơn giá điện (₫/kWh)", 1000000],
  ["water_start", "Nước đầu kỳ (m³)", 10000000], ["water_end", "Nước cuối kỳ (m³)", 10000000], ["water_rate", "Đơn giá nước (₫/m³)", 1000000],
] as const;
export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const actor = await currentRole();
  if (!actor || actor.role !== "admin") redirect("/admin");
  const { state } = await searchParams;
  const records = await rentalRecords();
  if (!records) return <section className="student-note"><Link className="back" href="/admin">← Quản trị</Link><p>Chưa tải được dữ liệu người thuê.</p></section>;
  return <section className="tenant-section">
    <Link className="back" href="/admin">← Về trang quản trị</Link>
    <div className="student-page-title"><h1>Quản lý người thuê</h1><p>Liên kết hợp đồng rồi ghi điện, nước và hóa đơn theo tháng. Trang này không xử lý thanh toán.</p></div>
    {state === "ok" && <p className="student-note" role="status">Đã lưu.</p>}
    {state === "invalid" && <p className="student-note" role="alert">Kiểm tra mã, ngày và chỉ số. Chỉ số cuối không được nhỏ hơn đầu kỳ.</p>}
    {state === "failed" && <p className="student-note" role="alert">Không lưu được. Kiểm tra mã tài khoản, mã hợp đồng hoặc kỳ hóa đơn có bị trùng không.</p>}
    <div className="student-bottom">
      <section className="student-note"><h2>Thêm hợp đồng</h2><p>Lấy mã liên kết từ mục Hồ sơ của người thuê.</p>
        <form action={addTenancy} className="student-budget">
          <label>Mã liên kết người thuê<input required name="tenant_id" maxLength={36}/></label>
          <div className="student-input-grid">
            <label>Mã hợp đồng<input required name="contract_code" maxLength={60}/></label>
            <label>Tên phòng<input required name="room_label" maxLength={120}/></label>
            <label>Bắt đầu thuê<input required name="starts_on" type="date"/></label>
            <label>Kết thúc thuê (nếu có)<input name="ends_on" type="date"/></label>
            <label>Tiền thuê (₫)<input required name="monthly_rent" type="number" min="0" max="100000000" step="1"/></label>
            <label>Tiền cọc (₫)<input required name="deposit" type="number" min="0" max="100000000" step="1"/></label>
          </div>
          <label>Điều khoản tóm tắt<textarea name="terms" rows={4} maxLength={4000}/></label>
          <Button type="submit">Lưu hợp đồng</Button>
        </form>
      </section>
      <section className="student-note"><h2>Lập hóa đơn tháng</h2>
        {!records.contracts.length ? <p>Thêm hợp đồng trước khi lập hóa đơn.</p> : <form action={addTenantInvoice} className="student-budget">
          <label>Hợp đồng<select name="tenancy_id" required defaultValue=""><option value="" disabled>Chọn hợp đồng</option>{records.contracts.map((c) => <option key={c.id} value={c.id}>{c.contract_code} · {c.room_label}</option>)}</select></label>
          <div className="student-input-grid">
            <label>Kỳ hóa đơn (YYYY-MM)<input name="period" required placeholder="2026-12" pattern="[0-9]{4}-[0-9]{2}" maxLength={7}/></label><label>Hạn thu<input type="date" required name="due_on"/></label>
            {billFields.map(([key, label, max]) => <label key={key}>{label}<input required name={key} type="number" min="0" max={max} step="1"/></label>)}
          </div>
          <Button type="submit">Lưu hóa đơn</Button>
        </form>}
      </section>
    </div>
    {records.invoices.length > 0 && <section className="listing-stack" aria-label="Các hóa đơn đã lập">{records.invoices.map((item) => <article className="student-note tenant-record" key={item.id}>
      <h2>{records.contracts.find((c) => c.id === item.tenancy_id)?.room_label} · {item.period.slice(0,7)} · {vnd(item.total_vnd)}</h2>
      {item.paid_on ? <p>Đã thu ngày {dateLabel(item.paid_on)}</p> : <form action={recordPaid} className="student-budget tenant-pay"><input type="hidden" name="id" value={item.id}/><label>Ngày chủ trọ đã thu<input type="date" name="paid_on" required/></label><Button variant="outline" type="submit">Ghi nhận đã thu</Button></form>}
    </article>)}</section>}
  </section>;
}

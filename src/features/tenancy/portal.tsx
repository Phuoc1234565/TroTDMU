import Link from "next/link";
import { PrintRental } from "./print";
import { FileText, Zap, Droplet, Receipt } from "lucide-react";
import { vnd } from "@/features/listings/costs";
import { dateLabel } from "@/features/listings/presentation";
import { rentalRecords, type Invoice } from "./data";

export const privateViews = ["hop-dong", "dien-nuoc", "hoa-don"] as const;
export type PrivateView = (typeof privateViews)[number];

export const meterCosts = (bill: Invoice) => {
  const electricity = bill.electricity_end - bill.electricity_start;
  const water = bill.water_end - bill.water_start;
  return {
    electricity,
    water,
    electricityCost: electricity * bill.electricity_rate,
    waterCost: water * bill.water_rate,
  };
};

const titles = {
  "hop-dong": "Hợp đồng thuê",
  "dien-nuoc": "Tiền điện, nước",
  "hoa-don": "Hóa đơn tổng",
};

const subtitles = {
  "hop-dong": "Xem thông tin thuê, tiền cọc và các điều khoản đã được ghi nhận.",
  "dien-nuoc": "Đối chiếu chỉ số đầu, cuối và đơn giá từng kỳ.",
  "hoa-don": "Tiền phòng, điện, nước và phí khác được cộng theo từng kỳ.",
};

export async function TenantPortal({ view, userId }: { view: PrivateView; userId: string }) {
  const records = await rentalRecords(userId, view !== "hop-dong");
  const contractPage = view === "hop-dong";
  const unpaid = records?.invoices.filter((entry) => !entry.paid_on) ?? [];
  const outstanding = unpaid.reduce((total, entry) => total + entry.total_vnd, 0);

  return (
    <section
      className={view === "hoa-don" ? "tenant-section tenant-print-ready" : "tenant-section"}
    >
      <div className="student-page-title">
        <h1>{titles[view]}</h1>
        <p>{subtitles[view]}</p>
      </div>
      {view === "hoa-don" && !!records?.invoices.length && (
        <div className="tenant-summary">
          <div>
            <p>{unpaid.length} hóa đơn chưa thu</p>
            <strong>{vnd(outstanding)}</strong>
          </div>
          <PrintRental />
        </div>
      )}
      {!records ? (
        <div className="student-note" role="alert">
          Chưa tải được dữ liệu. Hãy tải lại trang.
        </div>
      ) : !records.contracts.length ? (
        <div className="student-note tenant-empty">
          <FileText size={25} aria-hidden="true" />
          <h2>Chưa có hợp đồng liên kết</h2>
          <p>
            Nếu đang thuê, hãy gửi mã liên kết trong{" "}
            <Link className="tenant-inline-link" href="/tai-khoan?muc=ho-so">
              Hồ sơ
            </Link>{" "}
            cho chủ trọ để ghép đúng tài khoản.
          </p>
        </div>
      ) : contractPage ? (
        <div className="tenant-record-grid">
          {records.contracts.map((c) => (
            <article key={c.id} className="student-note tenant-record">
              <p className="rental-kicker">HỢP ĐỒNG {c.contract_code}</p>
              <h2>{c.room_label}</h2>
              <dl className="tenant-breakdown">
                <div>
                  <dt>Bắt đầu thuê</dt>
                  <dd>{dateLabel(c.starts_on)}</dd>
                </div>
                <div>
                  <dt>Kết thúc</dt>
                  <dd>{c.ends_on ? dateLabel(c.ends_on) : "Chưa ghi ngày"}</dd>
                </div>
                <div>
                  <dt>Tiền thuê mỗi tháng</dt>
                  <dd>{vnd(c.monthly_rent)}</dd>
                </div>
                <div>
                  <dt>Tiền cọc</dt>
                  <dd>{vnd(c.deposit)}</dd>
                </div>
              </dl>
              {c.terms && <p className="tenant-terms">{c.terms}</p>}
            </article>
          ))}
        </div>
      ) : !records.invoices.length ? (
        <div className="student-note tenant-empty">
          <Receipt size={25} aria-hidden="true" />
          <h2>Chưa có kỳ tính tiền</h2>
          <p>Số liệu sẽ hiện sau khi chủ trọ ghi nhận hóa đơn.</p>
        </div>
      ) : (
        <div className="tenant-record-grid">
          {records.invoices.map((bill) => {
            const room = records.contracts.find((c) => c.id === bill.tenancy_id)?.room_label;
            const meter = meterCosts(bill);
            const title = `Tháng ${bill.period.slice(5, 7)}/${bill.period.slice(0, 4)}`;
            return (
              <article className="student-note tenant-record" key={bill.id}>
                <div className="tenant-record-head">
                  <div>
                    <p className="rental-kicker">{room}</p>
                    <h2>{title}</h2>
                  </div>
                  {view === "hoa-don" && (
                    <span
                      className={`listing-badge ${bill.paid_on ? "badge-approved" : "badge-pending"}`}
                    >
                      {bill.paid_on ? "Đã thu" : "Chưa thu"}
                    </span>
                  )}
                </div>
                {view === "dien-nuoc" ? (
                  <div className="tenant-meters">
                    <div className="meter-electric">
                      <h3>
                        <Zap size={16} aria-hidden="true" /> Điện
                      </h3>
                      <p>
                        {bill.electricity_start} → {bill.electricity_end} kWh
                      </p>
                      <p>
                        {meter.electricity} kWh × {vnd(bill.electricity_rate)}
                      </p>
                      <strong>{vnd(meter.electricityCost)}</strong>
                    </div>
                    <div className="meter-water">
                      <h3>
                        <Droplet size={16} aria-hidden="true" /> Nước
                      </h3>
                      <p>
                        {bill.water_start} → {bill.water_end} m³
                      </p>
                      <p>
                        {meter.water} m³ × {vnd(bill.water_rate)}
                      </p>
                      <strong>{vnd(meter.waterCost)}</strong>
                    </div>
                  </div>
                ) : (
                  <>
                    <dl className="tenant-breakdown">
                      <div>
                        <dt>Tiền phòng</dt>
                        <dd>{vnd(bill.rent)}</dd>
                      </div>
                      <div>
                        <dt>Điện ({meter.electricity} kWh)</dt>
                        <dd>{vnd(meter.electricityCost)}</dd>
                      </div>
                      <div>
                        <dt>Nước ({meter.water} m³)</dt>
                        <dd>{vnd(meter.waterCost)}</dd>
                      </div>
                      <div>
                        <dt>Phí khác</dt>
                        <dd>{vnd(bill.other_fees)}</dd>
                      </div>
                      <div className="tenant-total">
                        <dt>Tổng hóa đơn</dt>
                        <dd>{vnd(bill.total_vnd)}</dd>
                      </div>
                    </dl>
                    <p>
                      {bill.paid_on
                        ? "Đã thu ngày " + dateLabel(bill.paid_on)
                        : "Hạn thu " + dateLabel(bill.due_on)}
                    </p>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

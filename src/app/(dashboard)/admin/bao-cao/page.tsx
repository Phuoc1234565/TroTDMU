import Link from "next/link";
import { notFound } from "next/navigation";
import { currentRole } from "@/features/listings/data";
import { ReportReview } from "@/features/interactions/forms";
import { dateLabel } from "@/features/listings/presentation";
export const dynamic="force-dynamic";
export const metadata={title:"Báo cáo tin",robots:{index:false,follow:false}};
const reasonLabels:Record<string,string>={incorrect:"Thông tin không đúng",unavailable:"Phòng không còn trống",unsafe:"Nội dung đáng ngờ",other:"Lý do khác"};
const statusLabels:Record<string,string>={open:"Đang chờ",resolved:"Đã xử lý",dismissed:"Đã bác"};
export default async function ReportsPage(){
  const acc=await currentRole();
  if(acc?.role!=="admin") notFound();
  const result=await acc.client.from("room_reports").select("id,listing_id,reason,detail,status,created_at").order("resolved_at",{ascending:true,nullsFirst:true}).order("created_at",{ascending:false}).limit(60);
  const ids=[...new Set((result.data??[]).map(r=>r.listing_id))];
  const listings=ids.length ? await acc.client.from("listings").select("id,title").in("id",ids) : {data:[]};
  const titles=new Map((listings.data??[]).map(l=>[l.id,l.title]));
  return <section className="subpage listing-stack"><Link href="/admin" className="back">← Khu quản trị</Link><h1>Báo cáo tin</h1>
    <p>Đánh dấu kết quả sau khi xem xét. Nếu cần ẩn tin, dùng thao tác riêng ở Khu quản trị.</p>
    {result.error ? <p role="alert">Chưa tải được báo cáo.</p> : !result.data?.length ? <p>Chưa có báo cáo.</p> : result.data.map(r=><article key={r.id} className="listing-surface listing-stack">
      <h2>{titles.get(r.listing_id)??"Tin không còn khả dụng"}</h2><p>{statusLabels[r.status]} · {dateLabel(r.created_at)}</p>
      <p>{reasonLabels[r.reason]}</p>{r.detail && <p>{r.detail}</p>}{r.status==="open" && <ReportReview id={r.id}/>}
    </article>)}
  </section>;
}

"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { type InteractionState, revealContact, resolveReport, saveContact, sendReport, toggleFavorite } from "./actions";
const blank:InteractionState={};
function Feedback({state}:{state:InteractionState}) {
  return state.error ? <p className="listing-error" role="alert">{state.error}</p> : state.message ? <p role="status">{state.message}</p> : null;
}
export function Favorite({id,slug,initial}:{id:string;slug:string;initial:boolean}) {
  const [state,action,busy]=useActionState(toggleFavorite.bind(null,slug),{saved:initial});
  return <form action={action} className="listing-inline"><input type="hidden" value={id} name="id"/>
    <Button type="submit" name="intent" value={state.saved?"remove":"add"} variant="outline" disabled={busy}>{state.saved?"Bỏ lưu phòng":"Lưu phòng"}</Button><Feedback state={state}/></form>;
}
export function Report({slug}:{slug:string}) {
  const [state,action,busy]=useActionState(sendReport.bind(null,slug),blank);
  return <details><summary>Báo cáo tin</summary><form action={action} className="listing-form">
    <label>Lý do<select name="reason" defaultValue="incorrect">
      <option value="incorrect">Thông tin không đúng</option><option value="unavailable">Phòng không còn trống</option><option value="unsafe">Nội dung đáng ngờ</option><option value="other">Lý do khác</option>
    </select></label><label>Ghi chú (không bắt buộc)<textarea name="detail" maxLength={350}/></label>
    <Button type="submit" disabled={busy}>Gửi báo cáo</Button><Feedback state={state}/>
  </form></details>;
}
export function ContactReveal({slug}:{slug:string}) {
  const [state,action,busy]=useActionState(revealContact.bind(null,slug),blank);
  return <form action={action} className="listing-inline"><Button type="submit" disabled={busy}>Xem số liên hệ</Button>
    {state.phone && <p role="status"><a href={"tel:"+state.phone}>{state.phone}</a></p>}<Feedback state={state}/></form>;
}
export function ContactManage({id}:{id:string}) {
  const [state,action,busy]=useActionState(saveContact.bind(null,id),blank);
  return <section className="listing-surface listing-stack"><h2>Liên hệ riêng</h2>
    <p>Số không nằm trong trang công khai. Chỉ người đã đăng nhập mới có thể yêu cầu xem khi phòng đã duyệt và còn trống. Không hiển thị liên hệ trên tin mẫu.</p>
    <form action={action} className="listing-form"><label>Số điện thoại mới<input name="phone" type="tel" autoComplete="tel" maxLength={24}/></label>
      <div className="listing-inline"><Button type="submit" name="intent" value="save" disabled={busy}>Lưu liên hệ</Button><Button type="submit" name="intent" variant="outline" value="remove" disabled={busy}>Gỡ liên hệ</Button></div>
      <Feedback state={state}/>
    </form></section>;
}
export function ReportReview({id}:{id:string}) {
  const [state,action,busy]=useActionState(resolveReport.bind(null,id),blank);
  return <form action={action} className="listing-inline">
    <Button type="submit" name="status" value="resolved" disabled={busy}>Đánh dấu đã xử lý</Button>
    <Button type="submit" name="status" value="dismissed" variant="outline" disabled={busy}>Bác báo cáo</Button><Feedback state={state}/>
  </form>;
}

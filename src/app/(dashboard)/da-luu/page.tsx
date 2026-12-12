import Link from "next/link";
import { redirect } from "next/navigation";
import { currentRole, guestClient, type Listing } from "@/features/listings/data";
import { RoomCard } from "@/features/listings/presentation";
import { Favorite } from "@/features/interactions/forms";
export const dynamic="force-dynamic";
export const metadata={title:"Phòng đã lưu",robots:{index:false,follow:false}};
export default async function SavedRooms() {
  const acc=await currentRole();
  if(!acc) redirect("/dang-nhap?next=%2Fda-luu");
  const saved=await acc.client.from("room_favorites").select("listing_id,created_at").eq("user_id",acc.user.id).order("created_at",{ascending:false}).limit(48);
  const ids=(saved.data??[]).map(r=>r.listing_id);
  const g=guestClient();
  const result=ids.length && g ? await g.from("public_listings").select("*").in("id",ids) : { data:[],error:null };
  const rooms=new Map(((result.data??[]) as unknown as Listing[]).map(l=>[l.id,l]));
  return <section className="subpage listing-stack"><Link href="/phong-tro" className="back">← Tìm phòng</Link>
    <h1>Phòng đã lưu</h1><p>Danh sách chỉ hiển thị trên tài khoản của bạn.</p>
    {saved.error || result.error ? <p role="alert">Chưa tải được phòng đã lưu.</p> : !ids.length ? <p>Bạn chưa lưu phòng nào.</p> :
      <div className="room-grid">{ids.map((id)=>{
        const room=rooms.get(id);
        return <div className="listing-stack" key={id}>{room ? <RoomCard item={room}/> : <p>Tin này không còn công khai.</p>}
          <Favorite id={id} slug={room?.slug??""} initial/>
        </div>;
      })}</div>}
  </section>;
}

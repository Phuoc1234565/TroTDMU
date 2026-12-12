import Link from "next/link";
import type { SearchItem } from "./data";
import { distanceLabel } from "./filters";

type Campus = { id: string; name: string; latitude: number; longitude: number };
type Point = { lat: number; lng: number };
const usable = ({ lat, lng }: Point) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

export function ApproximateMap({ items, campuses, url }: { items: SearchItem[]; campuses: Campus[]; url: string }) {
  const rooms = items.map((item,index) => ({ item, index, lat: Number(item.approx_lat), lng: Number(item.approx_lng) })).filter(usable);
  const campusPoints = campuses.filter((campus) => rooms.some((room) => room.item.campus_id === campus.id))
    .map((campus) => ({ campus, lat: Number(campus.latitude), lng: Number(campus.longitude) })).filter(usable);
  if (!rooms.length) return <p className="listing-notice" role="status">Chưa có tọa độ để hiện sơ đồ. Danh sách phòng bên dưới vẫn dùng được.</p>;
  // Tọa độ làm tròn: các tin cùng khu dùng chung một chấm. Không tạo độ chính xác giả.
  const groups = new Map<string, typeof rooms>();
  for (const room of rooms) {
    const key = room.lat + ":" + room.lng;
    groups.set(key, [...(groups.get(key) ?? []), room]);
  }
  const points = [...rooms, ...campusPoints];
  const lat = (Math.min(...points.map((p) => p.lat)) + Math.max(...points.map((p) => p.lat))) / 2;
  const lng = (Math.min(...points.map((p) => p.lng)) + Math.max(...points.map((p) => p.lng))) / 2;
  const scale = Math.max(.015, ...points.map((p) => Math.max(Math.abs(p.lat-lat) * 1.55, Math.abs(p.lng-lng)))) * 2;
  const px = (p: Point) => 300 + 515 * (p.lng-lng) / scale;
  const py = (p: Point) => 150 - 470 * (p.lat-lat) / scale;
  return <section className="listing-surface listing-stack" aria-label="Bản đồ xấp xỉ">
    <h2>Sơ đồ vị trí xấp xỉ</h2>
    <p>Không hiển thị địa chỉ cửa phòng. Các điểm trùng tọa độ được gộp. Khoảng cách tính theo đường chim bay từ mốc cơ sở, không phải đường đi bộ.</p>
    {rooms.some(({item}) => item.is_demo) && <p className="listing-notice">Điểm dữ liệu mẫu chỉ để minh họa.</p>}
    <svg className="search-map" viewBox="0 0 600 300" role="img" aria-label="Sơ đồ phòng trọ và cơ sở; số trên chấm khớp danh sách ngay bên dưới">
      {[50,100,150,200,250].map((y) => <path key={"y"+y} d={`M0 ${y}H600`} stroke="#cbd9ce"/>)}
      {[50,100,150,200,250,300,350,400,450,500,550].map((x) => <path key={"x"+x} d={`M${x} 0V300`} stroke="#cbd9ce"/>)}
      {campusPoints.map((p) => <g key={p.campus.id}><rect x={px(p)-10} y={py(p)-10} width="20" height="20" rx="3" fill="#a4391f" stroke="#fff" strokeWidth="2"/><title>{p.campus.name}</title></g>)}
      {[...groups].map(([key,[p,...others]],i) => <g key={key} className="map-mark"><circle cx={px(p)} cy={py(p)} r="17" fill="#185f49" stroke="#fff" strokeWidth="3"/><text x={px(p)} y={py(p)+5} textAnchor="middle" fill="white" fontSize="14">{i+1}</text><title>{[p,...others].map(({ item }) => item.title).join(", ")}</title></g>)}
      <text x="565" y="23" fill="#264a39" fontSize="15">↑ B</text>
    </svg>
    <p className="search-map-key">● Phòng trọ · ■ Cơ sở</p>
    <ol className="search-map-list">{[...groups.values()].map((group) => <li key={group[0].item.id}>{group.map(({ item }) =>
      <Link key={item.id} href={`/phong-tro/${item.slug}?quay-ve=${encodeURIComponent(url)}`}>{item.title} · {distanceLabel(item.distance_m)}</Link>)}</li>)}</ol>
  </section>;
}

import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  KeyRound,
  MapPin,
  NotebookPen,
} from "lucide-react";
import { Button } from "@/components/ui/button";

function StreetIllustration() {
  return (
    <figure className="street">
      <div className="scene" aria-hidden="true">
        <div className="sun" />
        <div className="cloud" />
        <div className="cloud second" />
        <div className="block distant" />
        <div className="block near" />
        <div className="building">
          <div className="roof" />
          <div className="building-floors">
            {[0, 1, 2].map((floor) => (
              <div className="floor" key={floor}>
                <i />
                <i />
                <i />
                <b />
              </div>
            ))}
          </div>
          <div className="shop">
            <i />
            <i />
          </div>
        </div>
        <div className="tree tree-left" />
        <div className="tree tree-right" />
        <div className="ground" />
      </div>
      <figcaption>
        <span className="dot" /> Một góc phố sinh viên{" "}
        <span className="caption-end">Minh họa</span>
      </figcaption>
    </figure>
  );
}
const guide = [
  {
    icon: Banknote,
    title: "Tính đủ chi phí",
    body: "Hỏi riêng tiền thuê, tiền cọc, điện nước và các khoản thu khi dọn vào.",
  },
  {
    icon: MapPin,
    title: "Thử một lần đến lớp",
    body: "Đi thử từ phòng đến trường vào giờ học để ước lượng thời gian di chuyển.",
  },
  {
    icon: KeyRound,
    title: "Xem phòng trực tiếp",
    body: "Kiểm tra khóa cửa, nước sinh hoạt và trao đổi điều kiện thuê với chủ trọ.",
  },
];
export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">
            <span /> Sổ tay nhà trọ sinh viên
          </p>
          <h1>
            Tìm phòng trọ
            <br />
            <em>quanh TDMU.</em>
          </h1>
          <p className="intro">
            Một nơi để bắt đầu tìm chỗ ở gần Đại học Thủ Dầu Một, từ chi phí
            thuê đến những điều cần hỏi khi đi xem phòng.
          </p>
          <Button asChild>
            <Link href="/phong-tro">
              Xem phòng trọ <ArrowRight size={18} />
            </Link>
          </Button>
        </div>
        <StreetIllustration />
      </section>
      <section aria-labelledby="guide" className="guide">
        <div className="guide-heading">
          <NotebookPen size={24} />
          <h2 id="guide">Trước khi đi xem phòng</h2>
        </div>
        <div className="guide-grid">
          {guide.map(({ icon: Icon, title, body }) => (
            <article key={title}>
              <Icon size={26} strokeWidth={1.6} />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

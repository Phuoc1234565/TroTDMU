"use client";
import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function RoomGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [missing, setMissing] = useState<string[]>([]);
  const image = images[index];
  const step = (i: number) => setIndex((index + i + images.length) % images.length);
  return <section className="room-gallery" aria-label="Bộ ảnh phòng" onKeyDown={(event) => {
    if (images.length > 1 && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    }
  }}>
    {!image || missing.includes(image) ?
      <div className="listing-photo listing-photo-empty">Không tải được ảnh này</div> :
      <Image key={image} unoptimized width={1200} height={750} className="listing-photo" src={image}
        alt={"Ảnh phòng " + (index + 1) + ": " + title} onError={() => setMissing((old) => [...old,image])}/>}
    {images.length > 1 && <div className="gallery-controls">
      <button type="button" aria-label="Ảnh trước" onClick={() => step(-1)}><ChevronLeft size={20}/></button>
      <span aria-live="polite">Ảnh {index + 1} / {images.length}</span>
      <button type="button" aria-label="Ảnh tiếp" onClick={() => step(1)}><ChevronRight size={20}/></button>
    </div>}
  </section>;
}

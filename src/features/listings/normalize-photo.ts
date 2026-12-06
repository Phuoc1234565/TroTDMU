import sharp from "sharp";
import { photoBytes } from "./validation";

export async function normalizePhoto(input: Buffer): Promise<Buffer> {
  const src = sharp(input, { limitInputPixels: 24_000_000, failOn: "error" });
  const meta = await src.metadata();
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1) {
    throw new Error("Chỉ nhận ảnh JPEG, PNG hoặc WebP tĩnh.");
  }
  const bytes = await src.rotate().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  if (bytes.length > photoBytes) throw new Error("Ảnh sau xử lý vẫn quá lớn.");
  return bytes;
}

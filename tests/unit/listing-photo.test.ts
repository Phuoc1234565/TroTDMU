import { expect, test } from "vitest";
import sharp from "sharp";
import { normalizePhoto } from "../../src/features/listings/normalize-photo";

test("honors JPEG orientation and strips all EXIF, including synthetic GPS", async () => {
  const jpeg = await sharp({create:{width:96,height:48,channels:3,background:"#81a274"}})
    .jpeg().withMetadata({orientation:6}).withExifMerge({IFD3:{GPSLatitudeRef:"N", GPSLatitude:"10/1 59/1 0/1", GPSLongitudeRef:"E", GPSLongitude:"106/1 39/1 0/1"}}).toBuffer();
  const raw = await sharp(jpeg).metadata();
  expect(raw.orientation).toBe(6);
  expect(raw.exif?.length).toBeGreaterThan(0);
  const result = await sharp(await normalizePhoto(jpeg)).metadata();
  expect([result.format,result.width,result.height,result.exif,result.orientation]).toEqual(["webp",48,96,undefined,undefined]);
});

test("rejects non-photo input and SVG uploads", async () => {
  await expect(normalizePhoto(Buffer.from("not a photo"))).rejects.toThrow();
  await expect(normalizePhoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"></svg>'))).rejects.toThrow();
});

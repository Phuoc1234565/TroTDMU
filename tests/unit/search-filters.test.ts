import { describe, expect, it } from "vitest";
import { filterLink, isAmenity, parseFilters } from "../../src/features/search/filters";

describe("room search URL", () => {
  it("keeps Unicode, repeated amenities and radius when switching view or page", () => {
    const f = parseFilters({ q:"  gần  trường ", "khu-vuc":"Phú Lợi", "tien-nghi":["wifi","parking","wifi","bad"], "ban-kinh":"3", trang:"2", "trang-thai":"con-trong" });
    const url = new URL(filterLink(f,{mode:"map",page:3}),"https://example.invalid");
    expect(url.searchParams.get("q")).toBe("gần trường");
    expect(url.searchParams.getAll("tien-nghi")).toEqual(["parking","wifi"]);
    expect(url.searchParams.get("khu-vuc")).toBe("Phú Lợi");
    expect(url.searchParams.get("ban-kinh")).toBe("3");
    expect(url.searchParams.get("trang-thai")).toBe("con-trong");
    expect(url.searchParams.get("trang")).toBe("3");
    expect(url.searchParams.get("xem")).toBe("ban-do");
  });
  it("caps pagination and rejects ambiguous or invalid filter values", () => {
    const f = parseFilters({ q:["a","b"], "gia-toi-da":"-3", "co-so":"test", "ban-kinh":"99", xep:"oops", trang:"999", "tien-nghi":["constructor","wifi"] });
    expect(f).toMatchObject({q:"",maxRent:null,campus:null,radiusKm:null,sort:"moi",page:200,facilities:["wifi"]});
    expect(isAmenity("__proto__")).toBe(false);
  });
  it("does not carry empty defaults into a clean URL", () => {
    expect(filterLink(parseFilters({}))).toBe("/phong-tro");
  });
});

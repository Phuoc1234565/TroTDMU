import { afterEach, describe, expect, it, vi } from "vitest";
import { indexOrigin, publicMetadata, siteOrigin } from "../../src/lib/seo";
afterEach(() => vi.unstubAllEnvs());

describe("release metadata", () => {
  it.each(["http://example.com", "https://localhost", "https://u:p@example.com", "https://example.com/rooms", "https://example.com/?debug=1", "https://example.com/#work"])(
    "rejects an unsafe canonical origin: %s",
    (value) => expect(siteOrigin(value)).toBeUndefined(),
  );
  it("requires opt-in and prevents Vercel previews from indexing", () => {
    const url = "https://tro.example.com";
    expect(indexOrigin("false", "production", url)).toBeUndefined();
    expect(indexOrigin("true", "preview", url)).toBeUndefined();
    expect(indexOrigin("true", "production", url)).toBe(url);
  });
  it("keeps sample or filtered pages out of indexing even in production", () => {
    vi.stubEnv("SITE_URL", "https://tro.example.com");
    vi.stubEnv("TRO_ENABLE_INDEXING", "true");
    vi.stubEnv("VERCEL_ENV", "production");
    const input = { path: "/phong-tro", title: "Tìm phòng", description: "Xem chi phí phòng" };
    expect(publicMetadata(input).robots).toEqual({index: true, follow: true});
    const filtered = publicMetadata({...input, indexable: false});
    expect(filtered.robots).toEqual({index: false, follow: false});
    expect(filtered.alternates?.canonical).toBe("https://tro.example.com/phong-tro");
  });
});

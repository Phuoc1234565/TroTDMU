import { expect, it } from "vitest";
import { confirmationSettings } from "../../src/features/auth/email";

const api = "https://project.supabase.co";
const site = "https://tro.staging.example.com";
const trialSite = "http://127.0.0.1:3001";
const trialApi = "https://xqvitfezdqsaaqgfyzmz.supabase.co";
it("bản thử hosted chỉ dùng đúng project và loopback đã chọn", () => {
  expect(confirmationSettings(trialSite, trialApi, "1")).toEqual({
    callback: trialSite + "/auth/callback", mailpit: undefined,
  });
  expect(confirmationSettings(trialSite, trialApi)).toBeNull();
  expect(confirmationSettings(trialSite, api, "1")).toBeNull();
  expect(confirmationSettings("http://localhost:3001", trialApi, "1")).toBeNull();
  expect(confirmationSettings("http://127.0.0.1:3000", trialApi, "1")).toBeNull();
});
it("chỉ stack local nhận hướng dẫn Mailpit", () => {
  expect(
    confirmationSettings("http://127.0.0.1:3000", "http://127.0.0.1:54321"),
  ).toEqual({
    callback: "http://127.0.0.1:3000/auth/callback",
    mailpit: "http://127.0.0.1:54324",
  });
  expect(confirmationSettings(site + "/", api)).toEqual({
    callback: site + "/auth/callback",
    mailpit: undefined,
  });
});
it.each([
  ["http://127.0.0.1:3000", api],
  [site, "http://127.0.0.1:54321"],
  ["http://staging.example.com", api],
  ["https://localhost", api],
  ["https://127.0.0.1", api],
  ["https://demo.localhost", api],
  [site + "/?next=https://example.org", api],
  ["https://someone@tro.staging.example.com", api],
  [undefined, api],
])("từ chối cấu hình gửi thư sai %s / %s", (site, api) =>
  expect(confirmationSettings(site, api)).toBeNull(),
);

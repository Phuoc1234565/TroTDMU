import { defineConfig } from "@playwright/test";
const port = process.env.TRO_PLAYWRIGHT_PORT === "3010" ? 3010 : 3000;
const url = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  reporter: "list",
  use: {
    baseURL: url,
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (process.platform === "win32" ? "msedge" : undefined),
  },
  webServer: {
    command:
      "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port " + port,
    url,
    reuseExistingServer: true,
    timeout: 90000,
  },
});

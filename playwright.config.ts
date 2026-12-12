import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  use: {
    baseURL: "http://127.0.0.1:4173",
    // Full Chromium's modern headless mode includes the PDF viewer; the default
    // headless-shell binary downloads PDFs instead of navigating to their URL.
    channel: process.env.CI ? "chromium" : "msedge",
  },
  webServer: {
    command: "node scripts/serve-test.mjs",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
  },
  reporter: "list",
});

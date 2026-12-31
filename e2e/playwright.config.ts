import path from "node:path";
import { defineConfig } from "@playwright/test";
import { API_PORT, DATABASE, WEB_PORT } from "./settings";

export default defineConfig({
  testDir: import.meta.dirname,
  outputDir: path.join(import.meta.dirname, "test-results", String(WEB_PORT)),
  // A leftover test.only fails the run, instead of quietly skipping every other test
  forbidOnly: true,
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 7_000 },
  // On GitHub, also the report that .github/workflows/ci.yml uploads when the run fails
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: path.join(import.meta.dirname, "playwright-report") }]]
    : "list",
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    locale: "en-US",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `"${process.execPath}" "${path.resolve(import.meta.dirname, "..", "scripts", "dev.mjs")}"`,
    url: `http://127.0.0.1:${WEB_PORT}/api/stages`,
    env: {
      ACCOUNTABLE_DB: DATABASE,
      ACCOUNTABLE_API_PORT: String(API_PORT),
      ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
    },
    reuseExistingServer: false,
    stdout: "pipe",
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
    timeout: 120_000,
  },
});

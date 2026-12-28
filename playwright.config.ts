import { defineConfig, devices } from "@playwright/test";
import { testEnv } from "./tests/test-env";

const env = { ...(process.env as Record<string, string>), ...testEnv("humane_e2e_test") };
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;
/** Runs against the production build: "npm run build" first. "npm run test:e2e" also recreates the test database. */
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  workers: 3,
  timeout: 45_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://127.0.0.1:3495", launchOptions: { executablePath }, trace: process.env.CI ? "on-first-retry" : "off" },
  projects: [
    { name: "public", testMatch: /public|accessibility/, use: devices["Desktop Chrome"] },
    { name: "phone", testMatch: /responsive/, use: { ...devices["iPhone 15"], browserName: "chromium" } },
    { name: "tablet", testMatch: /responsive/, use: { ...devices["iPad (gen 7)"], browserName: "chromium" } },
    { name: "admin", testMatch: /admin/, use: devices["Desktop Chrome"], fullyParallel: false },
    // Replaces the whole database, so it waits for everything else.
    { name: "restore", testMatch: /restore/, use: devices["Desktop Chrome"], dependencies: ["public", "phone", "tablet", "admin"] },
  ],
  webServer: [
    { command: "node scripts/serve.mjs 3495", url: "http://127.0.0.1:3495/api/health", env, reuseExistingServer: false, gracefulShutdown: { signal: "SIGTERM", timeout: 2000 } },
    { command: "node scripts/serve.mjs 3496", url: "http://127.0.0.1:3496/api/health", env: { ...env, SITE_MODE: "public", APP_ENV: "production", DATABASE_URL: "" }, reuseExistingServer: false, gracefulShutdown: { signal: "SIGTERM", timeout: 2000 } },
  ],
});

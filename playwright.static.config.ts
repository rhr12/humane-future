import { defineConfig, devices } from "@playwright/test";

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;
/** Only for these tests. */
export const COLLECT_KEY = "test-key-".repeat(8);
/** The exported files, served by Cloudflare's own Pages emulator. See scripts/static/test-build.sh. */
export default defineConfig({
  testDir: "tests/static",
  forbidOnly: !!process.env.CI,
  workers: 3,
  fullyParallel: true,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:3497", launchOptions: { executablePath }, contextOptions: { reducedMotion: "reduce" } },
  webServer: { command: `../../deploy/pages/node_modules/.bin/wrangler pages dev . --ip 127.0.0.1 --port 3497 --kv REQUESTS --binding COLLECT_KEY=${COLLECT_KEY} --persist-to ../static-state`, cwd: "out/static-site", url: "http://127.0.0.1:3497", env: { WRANGLER_SEND_METRICS: "false" }, reuseExistingServer: false, timeout: 60_000 },
});

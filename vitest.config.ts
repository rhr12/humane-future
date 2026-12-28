import path from "node:path";
import { defineConfig } from "vitest/config";

const resolve = { alias: { "@": path.resolve(import.meta.dirname, "src") } };
export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: "unit", include: ["tests/unit/**/*.test.ts"], env: { APP_SECRET: "test-only-secret-value-0123456789abcdef" } } },
      { resolve, test: { name: "integration", include: ["tests/integration/**/*.test.ts"], globalSetup: "tests/setup-db.ts", fileParallelism: false, testTimeout: 30_000 } },
    ],
  },
});

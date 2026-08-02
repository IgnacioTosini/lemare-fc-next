import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (process.env.E2E_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.E2E_DATABASE_URL;
}

const externalBaseUrl = process.env.E2E_BASE_URL;
const artifactsDirectory = process.env.E2E_ARTIFACTS ?? join(tmpdir(), "lemare-fc-e2e");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  outputDir: join(artifactsDirectory, "results"),
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: join(artifactsDirectory, "report") }]],
  use: {
    baseURL: externalBaseUrl ?? "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    ...devices["Desktop Chrome"],
    channel: process.env.CI ? undefined : "chrome",
  },
  webServer: externalBaseUrl ? undefined : {
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: true,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL ?? "",
      NEXT_DIST_DIR: ".next-e2e",
    },
  },
});

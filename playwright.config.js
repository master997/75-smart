import { defineConfig, devices } from "@playwright/test";

// APP_DIR lets the same specs run against another checkout, e.g. c938dd8.
const cwd = process.env.APP_DIR || ".";
const port = Number(process.env.APP_PORT || 5310);

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: process.env.PW_JSON || "test-results/playwright.json" }]],
  use: {
    baseURL: `http://localhost:${port}`,
    timezoneId: "Europe/London",
    serviceWorkers: "block",
    actionTimeout: 5000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium-phone", use: { ...devices["Pixel 7"] } },
    { name: "webkit-phone", use: { ...devices["iPhone 14"] } },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${port} --strictPort`,
    cwd,
    port,
    reuseExistingServer: false,
  },
});

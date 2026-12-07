import { defineConfig, devices } from "@playwright/test";

// APP_DIR lets the same specs run against another checkout, e.g. c938dd8.
const cwd = process.env.APP_DIR ?? ".";
const port = 5310;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5310",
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
    command: "npx vite build && npx vite preview --port 5310 --strictPort",
    cwd,
    port,
    reuseExistingServer: false,
  },
});

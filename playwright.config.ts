import { defineConfig, devices } from "@playwright/test";

const BASE = process.env.VITE_BASE ?? "/atlas-da-economia-criativa/";

export const VIEWPORTS = [
  { name: "desktop-1920", width: 1920, height: 1080 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1366", width: 1366, height: 768 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
];

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: 0,
  workers: 2,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: { baseURL: `http://127.0.0.1:4173${BASE}`, ...devices["Desktop Chrome"], launchOptions: { args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] } },
  projects: VIEWPORTS.map((v) => ({ name: v.name, use: { viewport: { width: v.width, height: v.height }, isMobile: v.width < 500, hasTouch: v.width < 800 } })),
  webServer: { command: "npx vite preview --port 4173 --strictPort --host 127.0.0.1", url: `http://127.0.0.1:4173${BASE}`, reuseExistingServer: true, timeout: 60_000 },
});

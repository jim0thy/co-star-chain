// Browser tests: they play the real game in desktop Chrome, Chrome on Android and Safari on
// an iPhone. Set up once with `npm install && npx playwright install`, then
// `npm run test:browser`.
import { defineConfig, devices } from "playwright/test";

const base = "/co-star-chain/";
const port = 4172;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}${base}`,
    timezoneId: "Europe/London",
    locale: "en-GB",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "android", use: devices["Pixel 7"] },
    { name: "iphone", use: devices["iPhone 15"] },
  ],
  webServer: {
    command: `node e2e/server.mjs ${base} ${port}`,
    url: `http://localhost:${port}${base}`,
    reuseExistingServer: !process.env.CI,
  },
});

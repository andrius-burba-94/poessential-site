import { defineConfig, devices } from "@playwright/test";

// Browser tests for the exported site. Build first ("npm run build"); the tests serve out/ the way
// nginx does (scripts/serve.mjs) and never build on their own.
//
// Files named *.sweep.spec.ts check many window sizes and run in Chromium only, to keep the run
// short. Every other file runs in Chromium, Firefox and WebKit.

const CI = Boolean(process.env.CI);
const SWEEPS = /\.sweep\.spec\.ts$/;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: CI,
  // No retries: a flaky test is fixed, not retried.
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    [CI ? "github" : "list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    // On CI, outside links GitHub would not let the tests check become warnings in the run's log.
    ...(CI ? [["./e2e/warnings-reporter.ts"] as [string]] : []),
  ],
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run serve",
    url: "http://127.0.0.1:4173/",
    // Never reuse a server already on the port: it may be serving a different build.
    reuseExistingServer: false,
    timeout: 30_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testIgnore: SWEEPS },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testIgnore: SWEEPS },
  ],
});

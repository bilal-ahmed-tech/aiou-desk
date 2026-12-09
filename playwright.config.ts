import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests. The ones in e2e/public.spec.ts need no sign-in and no database.
 * The journey in e2e/journey.spec.ts needs a test Supabase project and two test accounts;
 * set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD (and run the migrations) to enable it.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000/login",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

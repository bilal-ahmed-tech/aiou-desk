import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests. The ones in e2e/public.spec.ts need no sign-in and no database.
 * The journey in e2e/journey.spec.ts needs a test Supabase project and two test accounts;
 * set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD (and run the migrations) to enable it.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Dev-mode compiles and the remote Supabase auth round-trip are slow on first hit.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Production build, not `next dev`: dev-mode compiles and auth redirects are
    // too slow for reliable assertions (and this project's drive is slow).
    command: "pnpm build && pnpm start",
    url: "http://localhost:3000/login",
    reuseExistingServer: true,
    timeout: 420_000,
  },
});

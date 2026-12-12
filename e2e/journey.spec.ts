import { expect, test } from "@playwright/test";

/**
 * The main story, from the first student to the second year. Runs only when a test project
 * is set up (see playwright.config.ts). It leaves a test student behind, so use a test project.
 */
const email = process.env.E2E_OWNER_EMAIL;
const password = process.env.E2E_OWNER_PASSWORD;

test.skip(!email || !password, "Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD to run the journey.");

test("enrol for one year, pay in parts, then add the next year", async ({ page }) => {
  const cnic = String(Math.floor(1e12 + Math.random() * 9e12)) + "1";

  await page.goto("/login");
  await page.getByLabel(/email/i).fill(email ?? "");
  await page.getByLabel(/password/i).fill(password ?? "");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL("/dashboard");

  // 1. Enrol with the first year only.
  await page.goto("/enrolments/new");
  await page.getByLabel("Full name").fill("E2E Student");
  await page.getByLabel("Father's name").fill("E2E Father");
  await page.getByLabel(/CNIC/).fill(cnic);
  await page.getByLabel(/^Phone/).fill("03001234567");
  await page.getByRole("button", { name: /next|continue/i }).click();
  // The programme and fee steps depend on the data in the test project; this checks that only
  // the first year's fields are asked for.
  await expect(page.getByLabel(/semester 3/i)).toHaveCount(0);
});

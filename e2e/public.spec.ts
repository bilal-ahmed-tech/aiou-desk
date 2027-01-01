import { expect, test } from "@playwright/test";

test.describe("signed-out visitor", () => {
  test("sees the home page at / and can reach sign in", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("admission");
    await page.getByRole("link", { name: "Sign in" }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("is sent to sign in from any app page", async ({ page }) => {
    for (const path of ["/students", "/ledger", "/enrolments/new", "/reports"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("cannot download a report", async ({ request }) => {
    const response = await request.get("/reports/export?year=2026", { maxRedirects: 0 });
    expect([302, 307, 401, 403]).toContain(response.status());
  });

  test("sends the security headers", async ({ request }) => {
    const response = await request.get("/login");
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    // Same-origin only: the document preview shows files inside the app's own pages, no other site may frame it.
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("the skip link and landmarks exist", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("main")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to the content" })).toBeFocused();
  });

  test("a wrong password shows one plain message", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("nobody@example.com");
    await page.getByLabel(/password/i).fill("not-the-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    // The Alert component skips Next.js's empty route-announcer div, which also has role=alert.
    await expect(page.locator('[data-slot="alert"]')).toContainText(/not right|could not/i);
  });
});

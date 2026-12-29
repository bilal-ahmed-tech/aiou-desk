/**
 * Does each page show its title and controls before its data arrives?
 *
 * Slows every data request of the stand-in backend by 1.5 seconds, opens each signed-in page, and prints when the
 * page title appeared and when the last grey placeholder went away. The title comes after the sign-in lookup
 * (the first delayed request) and the data about one delay later; a page that still shows nothing until all
 * data is in would show both times close together. It also reports how much the page moved while filling in
 * (a score under 0.1 is good; over it the line says MOVED).
 *
 *   node scripts/stream-check.mjs
 *
 * Needs the app and the stand-in backend (see docs/06-testing.md).
 */
import { chromium } from "@playwright/test";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD, MOCK_URL } from "./config.mjs";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
await fetch(`${MOCK_URL}/__control/delay/0`);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(/dashboard/);
await page.waitForLoadState("networkidle");
// Add up how far things moved on the page while the data arrived (the browser's layout shift score).
await page.addInitScript(() => {
  window.__cls = 0;
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
});
const pages = [
  ["/payments", "Payments"], ["/students", "Students"], ["/admissions", "Admissions"],
  ["/ledger", "Income and expenses"], ["/audit", "Change history"], ["/reports", "Report for"],
  ["/settings", "Settings"], ["/team", "Team"], ["/problems", "Problems"], ["/dashboard", "Dashboard"],
  ["/enrolments/drafts", "Enrolment drafts"],
];
for (const [path, title] of pages) {
  await fetch(`${MOCK_URL}/__control/delay/1500`);
  const t0 = Date.now();
  await page.goto(`${BASE_URL}${path}`, { waitUntil: "commit" });
  await page.getByRole("heading", { level: 1, name: new RegExp(title) }).waitFor({ timeout: 20000 });
  const titleAt = Date.now() - t0;
  const skeletonThen = await page.locator('[role="status"], .animate-pulse').count();
  await fetch(`${MOCK_URL}/__control/delay/0`);
  await page.waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, null, { timeout: 30000 }).catch(() => {});
  const doneAt = Date.now() - t0;
  const shift = await page.evaluate(() => window.__cls);
  console.log(`${path.padEnd(20)} layout shift ${shift.toFixed(3)}  title at ${String(titleAt).padStart(5)} ms (placeholders then: ${String(skeletonThen).padStart(2)})  all data at ${String(doneAt).padStart(5)} ms${shift > 0.1 ? "  MOVED" : ""}`);
}
await fetch(`${MOCK_URL}/__control/delay/0`);
await browser.close();

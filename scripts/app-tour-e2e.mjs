// Opens every main page and every student tab in a real browser against the stand-in backend,
// and checks each one shows its heading, has no error message and no console error.
// Also checks the Payments tab numbers and that the real AIOU logo loads on the voucher.
//
//   (stand-in on 54321, app built against it and started)   node scripts/app-tour-e2e.mjs
import { chromium } from "@playwright/test";
import { BASE_URL as BASE, LOGIN_EMAIL, LOGIN_PASSWORD } from "./config.mjs";

const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const pass = [];
const fail = [];
const check = (name, ok, extra = "") =>
  (ok ? pass : fail).push(ok ? name : `${name}  <-- ${extra}`);

const browser = await chromium.launch(
  process.env.SWEEP_CHROMIUM ? { executablePath: process.env.SWEEP_CHROMIUM } : {},
);
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errors = [];
page.on(
  "console",
  (m) => m.type() === "error" && errors.push(`${page.url()} ${m.text().slice(0, 120)}`),
);
page.on("pageerror", (e) => errors.push(`${page.url()} pageerror ${e.message.slice(0, 120)}`));

await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
await Promise.all([
  page.waitForURL(/\/dashboard/, { timeout: 90_000 }),
  page.getByRole("button", { name: /sign in/i }).click(),
]);

async function opens(name, url, heading) {
  const res = await page.goto(`${BASE}${url}`, { waitUntil: "networkidle" });
  const body = await page.locator("body").innerText();
  const ok =
    (res?.status() ?? 0) < 400 &&
    heading.test(body) &&
    !/could not be loaded|Something went wrong|Application error/i.test(body);
  check(`${name} opens`, ok, `status ${res?.status()}`);
  return body;
}
async function firstId(url, re) {
  await page.goto(`${BASE}${url}`, { waitUntil: "networkidle" });
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  return hrefs.map((h) => h?.match(re)?.[1]).find(Boolean);
}

await opens("Dashboard", "/dashboard", /Needs attention/);
await opens("Admissions", "/admissions", /Admissions/);
await opens("Students", "/students", /Students/);
await opens("Payments", "/payments", /Payments/);
await opens("Income and expenses", "/ledger", /Income and expenses|Ledger/i);
await opens("Reports", "/reports", /Reports/);
await opens("Change history", "/audit", /Change history/);
await opens("Problems", "/problems", /Problems/);
await opens("Print admission form", "/admission-form", /Print admission form/);
await opens("Team", "/team", /Team/);
await opens("Backup and import", "/backup", /Backup/);
await opens("Settings", "/settings", /Settings/);
await opens("New enrolment", "/enrolments/new", /New enrolment/);
await opens("Drafts", "/enrolments/drafts", /Enrolment drafts/);

const student = await firstId("/students", new RegExp(`^/students/(${uuid})$`));
check("a student is listed", Boolean(student));
if (student) {
  for (const [tab, text] of [
    ["information", /Identity/i],
    ["admissions", /Programme/i],
    ["payments", /Paid so far/],
    ["education", /Education|degree/i],
    ["documents", /Document/i],
  ])
    await opens(`Student tab: ${tab}`, `/students/${student}?tab=${tab}`, text);

  const tabs = await page.locator('nav[aria-label="Student sections"] a').allInnerTexts();
  check("the student page has five tabs", tabs.length === 5, tabs.join(", "));

  await page.goto(`${BASE}/students/${student}?tab=payments`, { waitUntil: "networkidle" });
  const text = await page.locator("main").innerText();
  check("Payments tab shows a receipt number", /R-\d{4}-\d{4}/.test(text));
  check(
    "Payments tab shows paid and still to pay",
    /Paid so far/.test(text) && /Still to pay/.test(text),
  );
}

const admission = await firstId("/admissions", new RegExp(`^/admissions/(${uuid})$`));
check("an admission is listed", Boolean(admission));
if (admission) {
  await opens("Admission", `/admissions/${admission}`, /Balance due/);
  await opens("Voucher", `/admissions/${admission}/voucher`, /Fee voucher/);
  const logo = await page.locator('img[alt="Allama Iqbal Open University"]').first();
  const loaded = await logo
    .evaluate((img) => img.complete && img.naturalWidth > 0)
    .catch(() => false);
  check("the real AIOU logo loads on the voucher", loaded);
  await opens("Statement", `/admissions/${admission}/statement`, /Statement/);
  await opens("Next year", `/admissions/${admission}/next-year`, /year|semester/i);
}

console.log(`PASS ${pass.length}`);
for (const x of pass) console.log(`  ok    ${x}`);
console.log(`FAIL ${fail.length}`);
for (const x of fail) console.log(`  FAIL  ${x}`);
const real = errors.filter((e) => !/favicon|ERR_BLOCKED|net::|Failed to load resource/.test(e));
console.log("console errors:", real.length ? real : "none");
await browser.close();
process.exit(fail.length === 0 && real.length === 0 ? 0 : 1);

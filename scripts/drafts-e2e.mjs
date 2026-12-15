// Clicks through the enrolment draft flow in a real browser against the stand-in backend.
//
//   ROWS= node scripts/stand-in/server.mjs &            (the stand-in, port 54321)
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand_in pnpm build
//   pnpm start -p 3111 &
//   node scripts/drafts-e2e.mjs
//
// It checks: nothing saved for an untouched form, autosave, refresh restores, edits update one draft,
// no secrets stored, offline retry, two-tab conflict (both ways out), the list, delete with a confirm,
// bad draft ids, and that old plaintext browser drafts are wiped.
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3111";
const MOCK = process.env.MOCK_URL ?? "http://127.0.0.1:54321";
const pass = [];
const fail = [];
const check = (name, ok, extra = "") => (ok ? pass : fail).push(ok ? name : `${name}  <-- ${extra}`);
const control = async (path) => (await fetch(`${MOCK}/__control/${path}`)).json();

const browser = await chromium.launch(
  process.env.SWEEP_CHROMIUM ? { executablePath: process.env.SWEEP_CHROMIUM } : {},
);
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 140)));
page.on("pageerror", (e) => errors.push(`pageerror ${e.message.slice(0, 140)}`));

await control("reset");

// Sign in (the stand-in accepts any password).
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.setItem("enrolment-draft", JSON.stringify({ lmsPassword: "plain-secret" })));
await page.reload({ waitUntil: "networkidle" });
check("old browser draft removed by the sign-in page", (await page.evaluate(() => localStorage.getItem("enrolment-draft"))) === null);
await page.getByLabel(/email/i).fill("owner@example.com");
await page.getByLabel(/password/i).fill("not-a-real-password");
await Promise.all([page.waitForURL(/\/dashboard/, { timeout: 90_000 }), page.getByRole("button", { name: /sign in/i }).click()]);

await page.goto(`${BASE}/enrolments/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);
check("untouched form makes no draft", (await control("drafts")).length === 0);

await page.locator("#fullName").fill("Ayesha Draft Test");
await page.locator("#fatherName").fill("Khan");
await page.waitForSelector("text=/Draft saved at/", { timeout: 8000 }).catch(() => {});
let drafts = await control("drafts");
check("draft saved after typing", drafts.length === 1);
check("address carries ?draft=", /[?&]draft=[0-9a-f-]{36}/.test(page.url()), page.url());
const firstId = drafts[0]?.id;

await page.reload({ waitUntil: "networkidle" });
check("refresh restores the typed name", (await page.locator("#fullName").inputValue()) === "Ayesha Draft Test");
await page.waitForTimeout(2500);
check("resuming does not save by itself", (await control("drafts"))[0]?.version === 1);

await page.locator("#fatherName").fill("Khan Sr");
await page.waitForTimeout(2500);
drafts = await control("drafts");
check("edit updates the same draft", drafts.length === 1 && drafts[0].id === firstId && drafts[0].version === 2);
check("no secrets in the stored draft", !/lmsPassword|cmsPassword|studentPhoto|firstPaymentProof/.test(JSON.stringify(drafts[0]?.data ?? {})));

await control("fail/on");
await page.locator("#fatherName").fill("Khan Offline");
await page.waitForSelector("text=/Cannot reach the server/", { timeout: 8000 }).catch(() => {});
check("offline message shown", (await page.getByText(/Cannot reach the server/).count()) > 0);
check("typing kept on screen", (await page.locator("#fatherName").inputValue()) === "Khan Offline");
await control("fail/off");
await page.waitForSelector("text=/Draft saved at/", { timeout: 9000 }).catch(() => {});
await page.waitForTimeout(500);
check("saved once the connection is back", (await control("drafts"))[0]?.data?.fatherName === "Khan Offline");

// Two tabs, way out 1: keep mine as a new draft.
await control(`bump/${firstId}`);
await page.locator("#fatherName").fill("Khan Conflict");
await page.waitForSelector("text=/changed in another tab/", { timeout: 8000 }).catch(() => {});
check("conflict alert shown", (await page.getByRole("alert").filter({ hasText: "changed in another tab" }).count()) > 0);
check("other tab's copy not overwritten", (await control("drafts"))[0]?.data?.fatherName === "Khan Offline");
await page.getByRole("button", { name: "Keep mine as a new draft" }).click();
await page.waitForTimeout(1200);
drafts = await control("drafts");
check("keeping mine makes a second draft", drafts.length === 2);
check("old draft untouched", drafts.some((d) => d.id === firstId && d.data?.fatherName === "Khan Offline"));

// Two tabs, way out 2: load the newer copy.
const mine = drafts.find((d) => d.id !== firstId);
await page.goto(`${BASE}/enrolments/new?draft=${firstId}`, { waitUntil: "networkidle" });
await control(`bump/${firstId}`);
await page.locator("#fatherName").fill("Will be replaced");
await page.waitForSelector("text=/changed in another tab/", { timeout: 8000 }).catch(() => {});
await page.getByRole("button", { name: "Load the newer copy" }).click();
await page.waitForTimeout(1200);
check("loading the newer copy shows the saved text", (await page.locator("#fatherName").inputValue()) === "Khan Offline");
check("conflict alert is gone", (await page.getByRole("alert").filter({ hasText: "changed in another tab" }).count()) === 0);
await page.locator("#fatherName").fill("After loading newer");
await page.waitForTimeout(2500);
check("saving carries on from the newer copy", (await control("drafts")).find((d) => d.id === firstId)?.data?.fatherName === "After loading newer");
void mine;

await page.goto(`${BASE}/enrolments/drafts`, { waitUntil: "networkidle" });
check("drafts page lists both", (await page.getByRole("link", { name: /^Continue/ }).count()) === 2);
await page.setViewportSize({ width: 390, height: 800 });
check("no sideways scroll at 390", !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
await page.setViewportSize({ width: 1280, height: 900 });

await page.getByRole("button", { name: /^Delete/ }).first().click();
check("delete asks first", (await page.getByText("Delete this draft?").count()) === 1);
check("nothing deleted yet", (await control("drafts")).length === 2);
await page.getByRole("button", { name: "Keep it" }).click();
check("keep it cancels", (await control("drafts")).length === 2);
await page.getByRole("button", { name: /^Delete/ }).first().click();
await page.getByRole("button", { name: "Yes, delete" }).click();
await page.waitForTimeout(1500);
check("confirmed delete removes it", (await control("drafts")).length === 1);

await page.goto(`${BASE}/enrolments/new?draft=00000000-0000-4000-8000-00000000dead`, { waitUntil: "networkidle" });
check("missing draft shows a notice", (await page.getByText("That draft is no longer available").count()) === 1);
check("and a blank form", (await page.locator("#fullName").inputValue()) === "");
await page.goto(`${BASE}/enrolments/new?draft=not-a-uuid`, { waitUntil: "networkidle" });
check("garbage draft id handled", (await page.getByText("That draft is no longer available").count()) === 1);

const left = (await control("drafts"))[0];
await page.goto(`${BASE}/enrolments/new?draft=${left.id}`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Delete draft" }).click();
await page.getByRole("button", { name: "Yes, delete" }).click();
await page.waitForTimeout(1500);
check("deleting inside the form removes it", (await control("drafts")).length === 0);
check("and clears the form", (await page.locator("#fullName").inputValue()) === "");
check("address back to the new form", !/draft=/.test(page.url()), page.url());

// Draft limit
await page.goto(`${BASE}/enrolments/new`, { waitUntil: "networkidle" });
await control("fill/20");
await page.locator("#fullName").fill("Twenty First");
await page.waitForSelector("text=/20 drafts/", { timeout: 8000 }).catch(() => {});
check("the 21st draft is refused with a clear message", (await page.getByText(/already have 20 drafts/).count()) > 0);
check("the form still works", (await page.locator("#fullName").inputValue()) === "Twenty First");

console.log(`PASS ${pass.length}`);
for (const x of pass) console.log(`  ok    ${x}`);
console.log(`FAIL ${fail.length}`);
for (const x of fail) console.log(`  FAIL  ${x}`);
const real = errors.filter((e) => !/favicon|ERR_BLOCKED|net::|Failed to load resource/.test(e));
console.log("console errors:", real.length ? real : "none");
await browser.close();
process.exit(fail.length === 0 ? 0 : 1);

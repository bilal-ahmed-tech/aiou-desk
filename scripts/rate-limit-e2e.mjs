// Proves the rate limits through the real app, in a real browser, against the stand-in backend.
//
//   - A wrong sign-in is answered normally six times, then "Too many tries ...".
//   - A different email from the same address is still answered normally (a stranger cannot lock
//     the owner out), and the owner can still sign in.
//   - The seventh try is refused before the password is checked, so even the right password is
//     refused while the wait lasts.
//   - Downloads (report CSV) are answered ten times, then 429 with a Retry-After header.
//
// The app must run with SUPABASE_SERVICE_ROLE_KEY set (any 20+ character value works against the
// stand-in), because the counter is reached with that key. The stand-in counts only while this
// script has switched it on, and it switches it off again at the end.
//
//   (stand-in and app running)   node scripts/rate-limit-e2e.mjs
import { chromium } from "@playwright/test";
import { BASE_URL as BASE, MOCK_URL as MOCK, LOGIN_EMAIL, LOGIN_PASSWORD } from "./config.mjs";

const pass = [];
const fail = [];
const check = (name, ok, extra = "") => (ok ? pass : fail).push(ok ? name : `${name}  <-- ${extra}`);
const control = async (path) => (await fetch(`${MOCK}/__control/${path}`)).json();

await control("limiter/reset");
await control("limiter/on");

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  async function tryLogin(email, password) {
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await Promise.all([
      page.waitForURL(/\/login\?.*error=|\/dashboard/, { timeout: 30_000 }),
      page.getByRole("button", { name: /sign in/i }).click(),
    ]);
    await page.waitForLoadState("networkidle");
    return page.locator("body").innerText();
  }

  // 1. Six wrong tries are answered normally.
  let normal = 0;
  for (let i = 0; i < 6; i++) {
    const text = await tryLogin("nobody@example.com", "wrong-password");
    if (/email or password is not right/i.test(text) && !/Too many tries/i.test(text)) normal += 1;
  }
  check("six wrong sign-ins get the normal message", normal === 6, `${normal} of 6`);

  // 2. The seventh is refused with a wait.
  const seventh = await tryLogin("nobody@example.com", "wrong-password");
  check("the seventh wrong sign-in is refused with a wait", /Too many tries\. Please wait \d+ (minute|second)s? and try again\./.test(seventh), seventh.slice(0, 160));

  // 3. Even a right password for that email from this address is refused while the wait lasts.
  const stillBlocked = await tryLogin("nobody@example.com", LOGIN_PASSWORD);
  check("that email stays refused for the rest of the window", /Too many tries/i.test(stillBlocked), stillBlocked.slice(0, 160));

  // 4. Another email is not affected, so a stranger cannot lock the owner out.
  const other = await tryLogin("someone.else@example.com", "wrong-password");
  check("a different email is still answered normally", /email or password is not right/i.test(other) && !/Too many tries/i.test(other), other.slice(0, 160));

  // 5. The owner can still sign in.
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
  await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
  await Promise.all([page.waitForURL(/\/dashboard/, { timeout: 60_000 }), page.getByRole("button", { name: /sign in/i }).click()]);
  check("the owner can still sign in", /\/dashboard/.test(page.url()), page.url());

  // 6. Downloads: ten answered, the eleventh refused with Retry-After.
  const statuses = [];
  let last;
  for (let i = 0; i < 11; i++) {
    last = await context.request.get(`${BASE}/reports/export?year=2026`);
    statuses.push(last.status());
  }
  check("ten downloads are not refused", statuses.slice(0, 10).every((s) => s !== 429), statuses.join(","));
  check("the eleventh download is refused with 429", statuses[10] === 429, statuses.join(","));
  const retry = Number(last.headers()["retry-after"]);
  check("the refusal says how long to wait (Retry-After)", Number.isFinite(retry) && retry >= 1 && retry <= 600, String(last.headers()["retry-after"]));
  check("the refusal is plain text and not cached", /text\/plain/.test(last.headers()["content-type"] ?? "") && /no-store/.test(last.headers()["cache-control"] ?? ""), JSON.stringify(last.headers()));
} finally {
  await control("limiter/reset");
  await browser.close();
}

console.log(`PASS ${pass.length}`);
for (const x of pass) console.log(`  ok    ${x}`);
console.log(`FAIL ${fail.length}`);
for (const x of fail) console.log(`  FAIL  ${x}`);
process.exit(fail.length === 0 ? 0 : 1);

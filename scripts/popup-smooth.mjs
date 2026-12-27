/**
 * How smooth do dialogs and drop-down lists open and close on a phone?
 *
 * Opens and closes a dialog and a select list several times on an emulated phone with the processor
 * slowed 4 times, and records the time between frames. A frame that takes longer than 34 ms is a
 * visible hitch. Also checks that the popup is where it will end up from its first visible frame
 * (no jump), and that the dark layer and the dialog disappear together.
 *
 *   node scripts/popup-smooth.mjs [--slow 4] [--rounds 6]
 *
 * Needs the app and the stand-in backend (see docs/06-testing.md).
 */
import { chromium, devices } from "@playwright/test";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD } from "./config.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : Number(process.argv[i + 1]); };
const SLOW = arg("slow", 4);
const ROUNDS = arg("rounds", 6);

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices["iPhone 13"] });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(/dashboard/);

const watch = () => page.evaluate(() => {
  window.__d = [];
  let last = performance.now();
  window.__run = true;
  const tick = (t) => { window.__d.push(t - last); last = t; if (window.__run) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const stop = () => page.evaluate(() => { window.__run = false; return window.__d.slice(2); });

function summary(name, deltas) {
  const worst = Math.max(...deltas);
  const slow = deltas.filter((d) => d > 34).length;
  if (process.argv.includes("--detail")) console.log("  frame number and length of slow frames:", deltas.map((d, i) => [i, Math.round(d)]).filter(([, d]) => d > 34).map(([i, d]) => `${i}:${d}`).join(" "));
  const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
  console.log(`${name.padEnd(28)} frames ${String(deltas.length).padStart(4)}  average ${avg.toFixed(1)} ms  worst ${worst.toFixed(0)} ms  slow frames ${slow}`);
  return slow;
}

let bad = 0;
await cdp.send("Emulation.setCPUThrottlingRate", { rate: SLOW });

// Dialog on the admission page
await page.goto(`${BASE_URL}/admissions/00000000-0000-4000-8000-000000000200`, { waitUntil: "load" });
const trigger = page.getByRole("button", { name: /Edit details|Add AIOU student ID/ });
await trigger.waitFor({ timeout: 60000 });
// The very first open builds the dialog once, so it is done before measuring and reported on its own.
const firstOpen = Date.now();
await trigger.click();
await page.getByRole("dialog").waitFor();
console.log(`first open of a dialog took ${Date.now() - firstOpen} ms (phone slowed ${SLOW} times)`);
await page.keyboard.press("Escape");
await page.getByRole("dialog").waitFor({ state: "detached" });
await page.waitForTimeout(300);
await watch();
for (let i = 0; i < ROUNDS; i++) {
  await trigger.click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(350);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.waitForTimeout(150);
}
bad += summary("dialog open and close", await stop());

// Layer and dialog leave together
await trigger.click();
await page.getByRole("dialog").waitFor();
await page.waitForTimeout(350);
const gap = await page.evaluate(() => new Promise((resolve) => {
  const overlay = document.querySelector('[data-slot="dialog-overlay"]');
  const dialog = document.querySelector('[data-slot="dialog-content"]');
  const t0 = performance.now();
  let gone = { overlay: null, dialog: null };
  const poll = () => {
    const now = performance.now() - t0;
    if (gone.overlay === null && !overlay.isConnected) gone.overlay = now;
    if (gone.dialog === null && !dialog.isConnected) gone.dialog = now;
    if (gone.overlay !== null && gone.dialog !== null) resolve(gone);
    else requestAnimationFrame(poll);
  };
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  requestAnimationFrame(poll);
  setTimeout(() => resolve(gone), 2000);
}));
const diff = gap.overlay !== null && gap.dialog !== null ? Math.abs(gap.overlay - gap.dialog) : Infinity;
console.log(`layer and dialog removed ${diff === Infinity ? "never (stuck)" : `${diff.toFixed(0)} ms apart`}`);
if (diff > 60) bad += 1;

// Select list on the ledger page
await page.goto(`${BASE_URL}/ledger`, { waitUntil: "load" });
const add = page.getByRole("button", { name: /Add|New|Income|Expense/i }).first();
await add.waitFor({ timeout: 60000 });
await add.click();
const combo = page.getByRole("combobox").first();
await combo.waitFor({ timeout: 10000 });
await combo.click();
await page.getByRole("listbox").waitFor();
await page.keyboard.press("Escape");
await page.getByRole("listbox").waitFor({ state: "detached" });
await page.waitForTimeout(300);
await watch();
let jumped = 0;
for (let i = 0; i < ROUNDS; i++) {
  await combo.click();
  const list = page.getByRole("listbox");
  await list.waitFor();
  const first = await list.evaluate((e) => e.getBoundingClientRect().top);
  await page.waitForTimeout(350);
  const settled = await list.evaluate((e) => e.getBoundingClientRect().top);
  if (Math.abs(first - settled) > 12) jumped += 1;
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "detached" });
  await page.waitForTimeout(150);
}
bad += summary("select list open and close", await stop());
console.log(`select list moved after first frame ${jumped} of ${ROUNDS} times`);
if (jumped > 0) bad += 1;

await browser.close();
console.log(bad === 0 ? "\nSmooth." : "\nHitches found.");
process.exit(bad === 0 ? 0 : 1);

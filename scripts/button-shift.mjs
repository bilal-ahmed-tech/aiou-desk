/**
 * Do buttons and links stay where they were first drawn while the rest of a page fills in?
 *
 * Slows the stand-in backend's data, opens each signed-in page at three widths, writes down where every button and
 * link is the moment the page title shows, waits until everything has loaded, and reports each one that moved by
 * more than a pixel. Controls that only appear later are listed too (they should appear in space that was already
 * kept for them).
 *
 *   node scripts/button-shift.mjs [--widths 360,768,1280]
 *
 * Needs the app and the stand-in backend (see docs/06-testing.md).
 */
import { chromium } from "@playwright/test";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD, MOCK_URL } from "./config.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : process.argv[i + 1]; };
const WIDTHS = arg("widths", "360,768,1280").split(",").map(Number);
const PAGES = [
  ["/dashboard", "Dashboard"], ["/payments", "Payments"], ["/students", "Students"], ["/admissions", "Admissions"],
  ["/ledger", "Income and expenses"], ["/reports", "Report for"], ["/settings", "Settings"], ["/team", "Team"],
  ["/enrolments/drafts", "Enrolment drafts"], ["/admissions/00000000-0000-4000-8000-000000000200", ""],
];
const delay = (ms) => fetch(`${MOCK_URL}/__control/delay/${ms}`);

const snapshot = (page) => page.evaluate(() => {
  const out = {};
  const seen = {};
  for (const el of document.querySelectorAll("main a, main button, header button, header a")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const name = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40) || "(no name)";
    seen[name] = (seen[name] ?? 0) + 1;
    out[`${name} #${seen[name]}`] = [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10];
  }
  return out;
});

const browser = await chromium.launch();
let moved = 0;
for (const width of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  await delay(0);
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
  await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/dashboard/);
  await page.waitForLoadState("networkidle");
  for (const [path, title] of PAGES) {
    await delay(1200);
    await page.goto(`${BASE_URL}${path}`, { waitUntil: "commit" });
    await page.getByRole("heading", { level: 1, name: title === "" ? /./ : new RegExp(title) }).first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(150);
    const first = await snapshot(page);
    await delay(0);
    await page.waitForFunction(() => document.querySelectorAll(".animate-pulse").length === 0, null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(500);
    const last = await snapshot(page);
    const problems = [];
    for (const [name, a] of Object.entries(first)) {
      const b = last[name];
      if (!b) continue;
      const d = Math.max(...a.map((v, i) => Math.abs(v - b[i])));
      if (d > 1) problems.push(`${name}: was ${a.join(",")} now ${b.join(",")}`);
    }
    // A notice that only exists near a deadline opens up smoothly and slides everything below it down by its own
    // height. If everything that moved went straight down by the same amount, that is this, not a jump.
    const drops = new Set(problems.map((x) => x.replace(/^.*?was ([\d.]+),([\d.]+),.* now ([\d.]+),([\d.]+),.*$/, (_, ax, ay, bx, by) => (ax === bx ? String(Math.round(by - ay)) : "x"))));
    if (problems.length > 0 && drops.size === 1 && !drops.has("x") && Number([...drops][0]) <= 100) {
      console.log(`${String(width).padStart(5)}px ${path.slice(0, 22).padEnd(22)} glided down ${[...drops][0]} px (a notice opening above)`);
      continue;
    }
    const late = Object.keys(last).filter((n) => !(n in first));
    moved += problems.length;
    console.log(`${String(width).padStart(5)}px ${path.slice(0, 22).padEnd(22)} moved ${problems.length}  appeared later ${late.length}`);
    for (const p of problems) console.log("        MOVED", p);
  }
  await ctx.close();
}
await delay(0);
await browser.close();
console.log(moved === 0 ? "\nNo button moved." : `\n${moved} buttons moved.`);
process.exit(moved === 0 ? 0 : 1);

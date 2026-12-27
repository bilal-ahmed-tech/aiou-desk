/**
 * Layout shift check for the pages that have filters and a search box.
 *
 * For every width it changes each filter, types in the search box and clears it, while recording the
 * position and size of the heading, the count line, the search box and every filter row on every
 * animation frame. Anything above the results that moves or changes size while the page changes is a
 * shift. Also reports sideways scrolling of the whole page.
 *
 *   node scripts/filter-shift.mjs                      all four pages, all widths
 *   node scripts/filter-shift.mjs --pages admissions   only some pages
 *   node scripts/filter-shift.mjs --shots /tmp/rc/shift   also save a picture of each page and width
 *
 * Needs the app (BASE_URL, default in scripts/config.mjs) and the stand-in backend (see docs/06-testing.md).
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD } from "./config.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : (process.argv[i + 1] ?? fallback);
};
const BASE = arg("base", BASE_URL);
const ONLY = arg("pages", "").split(",").filter(Boolean);
const SHOTS = arg("shots", "");
const WIDTHS = arg("widths", "280,320,360,390,414,600,768,900,1024,1280,1536,1920,2500").split(",").map(Number);
const PAGES = [
  { name: "admissions", url: "/admissions", search: "ayesha" },
  { name: "students", url: "/students", search: "ayesha" },
  { name: "payments", url: "/payments", search: "ayesha" },
  { name: "ledger", url: "/ledger", search: "fee" },
].filter((p) => ONLY.length === 0 || ONLY.includes(p.name));

if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// Runs in the page: records what sits above the results on every frame.
const RECORDER = () => {
  window.__frames = [];
  const grab = () => {
    const main = document.querySelector("main");
    if (!main) return {};
    const out = {};
    const take = (key, el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      out[key] = [Math.round(r.top + window.scrollY), Math.round(r.height), Math.round(r.left), Math.round(r.width)];
    };
    take("h1", main.querySelector("h1"));
    take("count", main.querySelector("header p"));
    take("search", main.querySelector('[role="search"]'));
    main.querySelectorAll('nav[aria-label]:not([aria-label="Pages"])').forEach((n, i) => take(`chips${i}`, n));
    return out;
  };
  const loop = () => {
    window.__frames.push({ t: performance.now(), rects: grab(), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};

function shifts(frames, from) {
  const used = frames.filter((f) => f.t >= from);
  if (used.length < 2) return [];
  const first = used[0].rects;
  const problems = new Set();
  for (const f of used) {
    for (const [key, a] of Object.entries(first)) {
      const b = f.rects[key];
      if (!b) { problems.add(`${key} disappeared`); continue; }
      // top, height, left, width: allow 1px of rounding
      const names = ["top", "height", "left", "width"];
      a.forEach((v, i) => { if (Math.abs(v - b[i]) > 1) problems.add(`${key} ${names[i]} ${v} -> ${b[i]}`); });
    }
    if (f.sw > f.cw + 1) problems.add(`page scrolls sideways (${f.sw} > ${f.cw})`);
  }
  return [...problems];
}

const browser = await chromium.launch();
let failures = 0;
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(/dashboard/);

for (const def of PAGES) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${BASE}${def.url}`, { waitUntil: "load" });
    await page.locator("main h1").first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(600);
    await page.evaluate(RECORDER);
    const found = [];
    const note = async (what, action) => {
      const from = await page.evaluate(() => performance.now());
      await action();
      await page.waitForTimeout(1400);
      const frames = await page.evaluate(() => window.__frames.splice(0));
      // refill so the recorder keeps its array after splice
      const bad = shifts(frames, from);
      if (bad.length) found.push(`${what}: ${bad.join("; ")}`);
    };

    // every filter option that is not the current one
    const options = await page.locator('main nav[aria-label]:not([aria-label="Pages"]) a').evaluateAll((as) => as.map((a) => [a.closest("nav").getAttribute("aria-label"), a.textContent.trim()]));
    for (const [group, text] of options) {
      await page.goto(`${BASE}${def.url}`, { waitUntil: "load" });
      await page.locator("main h1").first().waitFor();
      await page.waitForTimeout(400);
      await page.evaluate(RECORDER);
      const link = page.locator(`main nav[aria-label="${group}"] a`, { hasText: text }).first();
      if ((await link.getAttribute("aria-current")) === "page") continue;
      await note(`${group} > ${text}`, () => link.click());
    }
    // search: type, then clear
    const box = page.locator('main [role="search"] input').first();
    if (await box.count()) {
      await page.goto(`${BASE}${def.url}`, { waitUntil: "load" });
      await page.locator("main h1").first().waitFor();
      await page.waitForTimeout(400);
      await page.evaluate(RECORDER);
      await note("search typed", () => box.fill(def.search));
      await note("search cleared", () => box.fill(""));
    }
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${def.name}-${width}.png`, fullPage: false });
    const label = `${def.name} @${width}`;
    if (found.length) {
      failures += found.length;
      console.log(`FAIL ${label}`);
      for (const f of found) console.log(`   ${f}`);
    } else console.log(`ok   ${label}`);
  }
}
await browser.close();
console.log(failures === 0 ? "\nNo layout shift found." : `\n${failures} shift(s) found.`);
process.exit(failures === 0 ? 0 : 1);

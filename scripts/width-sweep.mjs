#!/usr/bin/env node
/**
 * Width sweep: opens every page at many screen widths and looks for layout breaks.
 *
 *   pnpm sweep                       quick: the usual phone, tablet and desktop widths, each also 50px
 *                                    narrower and 50px wider
 *   pnpm sweep --mode full           quick, plus seeded random widths, dark theme, and the 2560 monitor
 *   pnpm sweep --pages dashboard,admissions     only pages whose name contains one of these
 *   pnpm sweep --shots fail          keep screenshots only for pages that have a problem (or none)
 *
 * It signs in with SWEEP_EMAIL and SWEEP_PASSWORD, so it works on the real app. To try it on
 * thousands of made-up students instead, start the stand-in backend first:
 *   ROWS=1500 pnpm stand-in
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand_in pnpm build
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand_in pnpm start -p 3111
 *
 * Options (flag or environment variable):
 *   --base-url / BASE_URL            default http://localhost:3111
 *   --mode quick|full                default quick
 *   --seed N                         seed for the random widths (default 1214), so a failing width repeats
 *   --random N                       how many random widths in full mode (default 24)
 *   --widths 280,390,768             only these widths (for a quick re-check after a fix)
 *   --shots all|fail|none            default all
 *   --concurrency N                  default 4
 *   --out DIR                        default sweep-output
 *   SWEEP_CHROMIUM=/path/to/chrome   use this browser instead of the one Playwright installed
 *
 * What counts as a problem:
 *   fails   the page scrolls sideways, something sticks out past the screen, text is cut off or squeezed
 *           into a thin column, two buttons or links overlap, an image is broken, a dialog is taller than
 *           the screen and cannot scroll, the console shows an error, a request fails.
 *   notes   text under 11px, tap targets under 24px on phones, a page with no main heading.
 * The report lists each problem once with the range of widths it happens at.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { BASE_URL, MOCK_URL, LOGIN_EMAIL as EMAIL, LOGIN_PASSWORD as PASSWORD } from "./config.mjs";

// ---------- options ----------
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith("--")) return args[i + 1];
  return process.env[`SWEEP_${name.toUpperCase().replace(/-/g, "_")}`] ?? fallback;
};
const BASE = (flag("base-url", BASE_URL)).replace(/\/$/, "");
const MODE = flag("mode", "quick") === "full" ? "full" : "quick";
const SEED = Number(flag("seed", 1214)) || 1214;
const RANDOM_COUNT = Number(flag("random", 24)) || 24;
const SHOTS = ["all", "fail", "none"].includes(flag("shots", "all")) ? flag("shots", "all") : "all";
const CONCURRENCY = Math.max(1, Number(flag("concurrency", 4)) || 4);
const ONLY = (flag("pages", "") || "").split(",").map((x) => x.trim()).filter(Boolean);
const STAMP = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const OUT = path.resolve(flag("out", "sweep-output"), STAMP);

// ---------- widths ----------
const STANDARD = [280, 320, 360, 375, 390, 412, 414, 428, 480, 540, 600, 640, 768, 800, 820, 834, 1024, 1112, 1280, 1366, 1440, 1536, 1600, 1920];
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function buildWidths() {
  const max = MODE === "full" ? 2610 : 2000;
  const set = new Set();
  const base = MODE === "full" ? [...STANDARD, 2560] : STANDARD;
  for (const w of base) for (const d of [-50, 0, 50]) if (w + d >= 280 && w + d <= max) set.add(w + d);
  if (MODE === "full") {
    const rand = mulberry32(SEED);
    while (set.size < base.length * 3 + RANDOM_COUNT) set.add(280 + Math.floor(rand() * (2000 - 280)));
  }
  return [...set].sort((a, b) => a - b);
}
// --range 320-2500 --step 20 gives every 20th width plus both sides of each breakpoint.
const RANGE = (flag("range", "") || "").split("-").map(Number);
const STEP = Math.max(1, Number(flag("step", 20)) || 20);
const STATE_STEP = Number(flag("state-step", 0)) || 0; // 0: open pop-ups only at a few widths, as before
const EDGES = [639, 640, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536];
function rangeWidths() {
  const [lo, hi] = RANGE;
  const set = new Set([lo, hi]);
  for (let w = lo; w <= hi; w += STEP) set.add(w);
  for (const e of EDGES) if (e >= lo && e <= hi) set.add(e);
  return [...set].sort((a, b) => a - b);
}
const ONLY_WIDTHS = (RANGE.length === 2 && RANGE[0] >= 200 && RANGE[1] > RANGE[0] ? rangeWidths().map(String).join(",") : flag("widths", "") || "").split(",").map((x) => Number(x.trim())).filter((x) => x >= 200);
const WIDTHS = ONLY_WIDTHS.length > 0 ? ONLY_WIDTHS.sort((a, b) => a - b) : buildWidths();
const THEMES = MODE === "full" ? ["light", "dark"] : ["light"];
const HEIGHT = (w) => (w < 600 ? 800 : w < 1100 ? 900 : 1000);

// ---------- what runs inside the page ----------
function inspectPage(arg) {
  const vw = typeof arg === "number" ? arg : arg.vw;
  const scopeEl = typeof arg === "object" && arg.scope ? document.querySelector(arg.scope) : null;
  const scoped = scopeEl !== null;
  const scopeRoot = scopeEl ?? document.body;
  const sr = scopeRoot.getBoundingClientRect();
  const bLeft = scoped ? sr.left : 0;
  const bRight = scoped ? sr.right : vw;
  const found = [];
  const add = (kind, severity, where, detail) => found.push({ kind, severity, where, detail });
  const short = (el) => {
    const parts = [];
    let e = el;
    for (let i = 0; i < 3 && e && e !== document.body; i++) {
      let s = e.tagName.toLowerCase();
      if (e.id) { parts.unshift(`${s}#${e.id}`); break; }
      const cls = [...e.classList].filter((c) => !/^(sm|md|lg|xl|2xl|print|dark|hover|focus|group|peer|data|aria|has|not|in)[:-]/.test(c) && !/[[\]/:]/.test(c)).slice(0, 2);
      if (cls.length) s += "." + cls.join(".");
      const text = (e.getAttribute("aria-label") ?? "").slice(0, 24);
      if (i === 0 && text) s += `[${text}]`;
      parts.unshift(s);
      e = e.parentElement;
    }
    return parts.join(" > ");
  };
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0;
  };
  const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
  const clipsSideways = (p) => /(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX);
  const contained = (el) => {
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      if (scoped && p === scopeRoot) break;
      if (p === document.body) continue;
      if (clipsSideways(p)) return true;
    }
    return false;
  };
  // An ancestor that hides what sticks out of it (overflow hidden or clip) and does not let anyone scroll to it.
  // A scroller (auto or scroll) between the two means the content can still be reached, so that is fine.
  const lostToClip = (el, r) => {
    for (let p = el.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
      if (scoped && p === scopeRoot) break;
      const pc = getComputedStyle(p);
      if (/(auto|scroll)/.test(pc.overflowX)) {
        // A box that scrolls up and down also allows sideways scroll by a few pixels. A control sticking out by that
        // little is a layout slip (it looks cut off), not a strip meant to be scrolled sideways.
        const intended = /\boverflow-x-(auto|scroll)\b/.test(String(p.className));
        const pr = p.getBoundingClientRect();
        const spill = Math.max(r.right - pr.right, pr.left - r.left);
        return !intended && spill > 1.5 && spill <= 24 ? p : null;
      }
      if (/(hidden|clip)/.test(pc.overflowX)) {
        if (pc.textOverflow === "ellipsis") return null;
        const pr = p.getBoundingClientRect();
        if (pr.width > 0 && (r.right > pr.right + 1.5 || r.left < pr.left - 1.5)) return p;
      }
    }
    return null;
  };
  const isFixed = (el) => {
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const pos = getComputedStyle(p).position;
      if (pos === "fixed" || pos === "sticky") return p;
    }
    return null;
  };

  const root = document.documentElement;
  if (!scoped && root.scrollWidth > vw + 1) add("page-scrolls-sideways", "fail", "page", `${root.scrollWidth - vw}px wider than the screen`);

  const all = [...scopeRoot.querySelectorAll("*")].filter((el) => !el.closest("script,style,svg,noscript,[hidden],nextjs-portal"));
  const wide = [];
  const clipped = [];
  const squeezed = [];
  const tiny = [];
  const spills = [];
  const lost = [];
  for (const el of all) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    // Visually hidden helpers (1px boxes) are not part of the layout.
    if (r.width <= 2 || r.height <= 2) continue;
    // Content that runs past its own box without being clipped or scrolled, such as a long figure in a small tile.
    if (cs.display !== "inline" && cs.overflowX === "visible" && cs.textOverflow !== "ellipsis" && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && !scoped && !/^(INPUT|TEXTAREA|SELECT|TABLE|THEAD|TBODY|TR|TD|TH)$/.test(el.tagName) && !contained(el)) spills.push(el);
    if (r.width > 2 && (r.right > bRight + 1 || r.left < bLeft - 1) && cs.position !== "fixed" && !contained(el) && !el.closest(".sr-only")) wide.push(el);
    if ((hasOwnText(el) || /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) && cs.position !== "fixed" && !el.closest(".sr-only") && cs.textOverflow !== "ellipsis") {
      const holder = lostToClip(el, r);
      if (holder) lost.push([el, holder]);
    }
    if (hasOwnText(el)) {
      const text = ownText(el);
      if (/(hidden|clip)/.test(cs.overflowX) && cs.textOverflow !== "ellipsis" && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && !el.closest(".sr-only")) clipped.push(el);
      const fs = parseFloat(cs.fontSize);
      const lh = parseFloat(cs.lineHeight) || fs * 1.4;
      if (text.length >= 10 && r.width < fs * 5 && r.height > lh * 3.5) squeezed.push(el);
      if (fs < 11 && text.length > 1 && !el.closest(".sr-only")) tiny.push(el);
    }
  }
  for (const el of spills.slice(0, 3)) add("content-spills", "fail", short(el), `content is ${el.scrollWidth}px in a ${el.clientWidth}px box${hasOwnText(el) ? `: “${ownText(el).slice(0, 30)}”` : ""}`);
  for (const el of wide.slice(0, 3)) add("sticks-out", "fail", short(el), `reaches ${Math.round(el.getBoundingClientRect().right)}px; its ${scoped ? "pop-up" : "screen"} ends at ${Math.round(bRight)}px`);
  for (const [el, holder] of lost.slice(0, 3)) add("cut-off-by-box", "fail", short(el), `“${(ownText(el) || el.getAttribute("aria-label") || el.tagName).slice(0, 40)}” is hidden by ${short(holder)}`);
  for (const el of clipped.slice(0, 3)) add("text-cut-off", "fail", short(el), `“${ownText(el).slice(0, 40)}”`);
  for (const el of squeezed.slice(0, 3)) add("text-squeezed", "fail", short(el), `“${ownText(el).slice(0, 40)}” in a ${Math.round(el.getBoundingClientRect().width)}px column`);
  if (tiny.length) add("tiny-text", "note", short(tiny[0]), `${tiny.length} text spots under 11px`);

  // broken pictures
  for (const img of document.images) {
    if (scoped && !scopeRoot.contains(img)) continue;
    if (shown(img) && img.complete && img.naturalWidth === 0 && img.getAttribute("src")) add("broken-image", "fail", short(img), img.getAttribute("src").slice(0, 80));
  }

  // buttons and links drawn on top of each other (compared only within the same fixed or flowing layer)
  const interactive = [...scopeRoot.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=checkbox],[role=link]")]
    .filter((el) => shown(el) && !el.closest(".sr-only") && !el.disabled && el.getBoundingClientRect().width > 4)
    .slice(0, 500);
  const layerOf = new Map(interactive.map((el) => [el, isFixed(el)]));
  let overlaps = 0;
  for (let i = 0; i < interactive.length && overlaps < 3; i++) {
    for (let j = i + 1; j < interactive.length && overlaps < 3; j++) {
      const a = interactive[i], b = interactive[j];
      if (layerOf.get(a) !== layerOf.get(b)) continue;
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w <= 2 || h <= 2) continue;
      const small = Math.min(ra.width * ra.height, rb.width * rb.height);
      if ((w * h) / small > 0.4) { overlaps++; add("controls-overlap", "fail", `${short(a)}  ×  ${short(b)}`, `${Math.round(w)}×${Math.round(h)}px of overlap`); }
    }
  }

  // small tap targets on phones (links inside a sentence are exempt)
  if (vw <= 700) {
    const small = interactive.filter((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (cs.display === "inline" || el.closest("p,li,dd,td")?.contains(el) && el.tagName === "A" && cs.display.startsWith("inline")) return false;
      return Math.min(r.width, r.height) < 24 && el.type !== "checkbox" && el.type !== "radio";
    });
    if (small.length) add("small-tap-target", "note", short(small[0]), `${small.length} controls under 24px`);
  }

  if (!scoped && !document.querySelector("h1")) add("no-main-heading", "note", "page", "no h1 on the page");
  return found;
}

const DIALOG_SEL = "[role=dialog],[data-slot=dialog-content],[data-slot=sheet-content]";
function inspectDialog(vh) {
  const d = document.querySelector("[role=dialog],[data-slot=dialog-content],[data-slot=sheet-content]");
  if (!d || !shown(d)) return [{ kind: "dialog-not-found", severity: "note", where: "dialog", detail: "no dialog opened" }];
  function shown(el) { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  const r = d.getBoundingClientRect();
  const out = [];
  const vw = document.documentElement.clientWidth;
  if (r.right > vw + 1 || r.left < -1) out.push({ kind: "dialog-sticks-out", severity: "fail", where: "dialog", detail: `spans ${Math.round(r.left)}–${Math.round(r.right)}px on a ${vw}px screen` });
  if (r.height > vh + 1) {
    const scrollable = /(auto|scroll)/.test(getComputedStyle(d).overflowY) || [...d.querySelectorAll("*")].some((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
    if (!scrollable) out.push({ kind: "dialog-too-tall", severity: "fail", where: "dialog", detail: `${Math.round(r.height)}px tall on a ${vh}px screen and it cannot scroll` });
  }
  return out;
}

// ---------- the enrolment wizard, driven to a given step with an existing student ----------
async function wizard(page, upTo, kind = "semester") {
  const press = async (loc) => { await loc.evaluate((el) => el.scrollIntoView({ block: "center" })); await loc.click(); };
  const next = async () => { await press(page.getByRole("button", { name: /^next/i })); await sleep(700); };
  await next();
  if (upTo === 2) return;
  // Matric and FSc have one fee a year (Year 1, Year 2); every other programme has semesters.
  const annual = kind === "annual";
  await press(page.locator("#groupCode"));
  await page.getByRole("option", { name: annual ? /matric/i : /bachelor|bs |associate/i }).first().click(); await sleep(250);
  await press(page.locator("#programmeCode")); await page.getByRole("option").first().click(); await sleep(250);
  if (!annual) await page.getByLabel(/number of semesters/i).fill("4");
  await next();
  if (upTo === 3) return;
  const period = annual ? "year" : "semester";
  await page.getByLabel(`Student fee, ${period} 1`).fill("7500");
  if (!annual) await page.getByLabel("Student fee, semester 2").fill("7500");
  await next();
}

// ---------- the pages ----------
function buildPages(ids) {
  const month = new Date().toISOString().slice(0, 7);
  const S = ids.student, A = ids.admission, P = ids.payment;
  const pages = [
    { name: "landing", url: "/", auth: false },
    { name: "login", url: "/login", auth: false },
    { name: "forgot-password", url: "/forgot-password", auth: false },
    { name: "login-notice", url: "/login?notice=Your+password+was+reset.+Sign+in+with+the+new+one.", auth: false },
    { name: "dashboard", url: "/dashboard" },
    { name: "dashboard-month", url: `/dashboard?month=${month}` },
    { name: "admissions", url: "/admissions" },
    { name: "admissions-page2", url: "/admissions?page=2" },
    { name: "admissions-filtered", url: "/admissions?status=all&money=owes&flag=check" },
    { name: "students", url: "/students" },
    { name: "students-page3", url: "/students?page=3" },
    { name: "payments", url: "/payments" },
    { name: "payments-page2", url: "/payments?page=2" },
    { name: "payments-cancelled", url: "/payments?filter=cancelled" },
    { name: "ledger", url: "/ledger" },
    { name: "ledger-page2", url: "/ledger?page=2" },
    { name: "reports", url: "/reports" },
    { name: "team", url: "/team" },
    { name: "settings", url: "/settings" },
    { name: "backup", url: "/backup" },
    { name: "audit", url: "/audit" },
    { name: "problems", url: "/problems" },
    { name: "admission-form", url: "/admission-form?admission=00000000-0000-4000-8000-000000000200" },
    { name: "audit-page2", url: "/audit?page=2" },
    { name: "enrolment-new", url: "/enrolments/new" },
    { name: "enrolment-drafts", url: "/enrolments/drafts" },
    { name: "change-password", url: "/change-password" },
    { name: "no-access", url: "/no-access" },
  ];
  if (ids.draft) pages.push({ name: "enrolment-draft-open", url: `/enrolments/new?draft=${ids.draft}` });
  if (S) {
    for (const tab of ["information", "admissions", "payments", "education", "documents"]) pages.push({ name: `student-${tab}`, url: `/students/${S}?tab=${tab}` });
    pages.push({ name: "enrolment-new-programme", url: `/enrolments/new?student=${S}` });
    pages.push({ name: "enrolment-wizard", url: `/enrolments/new?student=${S}`, states: [
      { name: "step-2-programme", run: (pg) => wizard(pg, 2) },
      { name: "step-3-fees", run: (pg) => wizard(pg, 3) },
      { name: "step-4-review", run: (pg) => wizard(pg, 4) },
      { name: "step-3-fees-matric", run: (pg) => wizard(pg, 3, "annual") },
      { name: "step-4-review-matric", run: (pg) => wizard(pg, 4, "annual") },
    ] });
  }
  if (A) {
    pages.push({ name: "admission", url: `/admissions/${A}` });
    pages.push({ name: "voucher", url: `/admissions/${A}/voucher` });
    pages.push({ name: "statement", url: `/admissions/${A}/statement` });
    pages.push({ name: "next-year", url: `/admissions/${A}/next-year` });
    if (P) pages.push({ name: "receipt", url: `/admissions/${A}/receipt/${P}` });
  }
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28);
  for (const p of pages) {
    const labels = ids.dialogs?.[p.name] ?? [];
    if (labels.length) p.states = [...(p.states ?? []), ...labels.map((l) => ({ name: slug(l), open: l, exact: true }))];
    if (p.name === "backup") p.states = [{ name: "setup-steps", run: (pg) => pg.locator("summary").first().click() }];
    if (/-(page\d|filtered|month|cancelled|notice|draft-open)$/.test(p.name)) p.sparse = true;
  }
  return pages.filter((p) => ONLY.length === 0 || ONLY.some((o) => p.name.includes(o)));
}

// ---------- running ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

async function signIn(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "load", timeout: 120_000 });
  await page.getByLabel(/email/i).fill(EMAIL);
  await page.getByLabel(/password/i).fill(PASSWORD);
  await Promise.all([page.waitForURL(/\/dashboard/, { timeout: 120_000 }), page.getByRole("button", { name: /sign in/i }).click()]);
  const state = await ctx.storageState();
  await ctx.close();
  return state;
}

async function discover(browser, state) {
  const ctx = await browser.newContext({ storageState: state, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const firstHref = async (url, re) => {
    await page.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 120_000 });
    const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    return hrefs.map((h) => h?.match(re)?.[1]).find(Boolean) ?? null;
  };
  const ids = {
    student: process.env.SWEEP_STUDENT_ID ?? (await firstHref("/students", new RegExp(`^/students/(${uuid})`))),
    admission: process.env.SWEEP_ADMISSION_ID ?? (await firstHref("/admissions", new RegExp(`^/admissions/(${uuid})$`))),
    payment: null,
    draft: null,
  };
  // The stand-in can make a few drafts on request, so the draft pages have something to show.
  try {
    const mock = MOCK_URL;
    await fetch(`${mock}/__control/reset`);
    await fetch(`${mock}/__control/fill/3`);
    const drafts = await (await fetch(`${mock}/__control/drafts`)).json();
    ids.draft = drafts[0]?.id ?? null;
  } catch {
    // A real backend has no such switch. The draft pages are then checked only when a draft exists.
  }
  // Every pop-up button on each page (Base UI marks them aria-haspopup="dialog"), one per kind, so none is missed.
  const dialogPages = { ledger: "/ledger", team: "/team" };
  if (ids.admission) dialogPages.admission = `/admissions/${ids.admission}`;
  if (ids.student) for (const tab of ["information", "admissions", "payments", "education", "documents"]) dialogPages[`student-${tab}`] = `/students/${ids.student}?tab=${tab}`;
  ids.dialogs = {};
  for (const [name, url] of Object.entries(dialogPages)) {
    await page.goto(`${BASE}${url}`, { waitUntil: "load", timeout: 120_000 });
    await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
    await sleep(400);
    ids.dialogs[name] = await page.evaluate(() => {
      const seen = new Set();
      const out = [];
      for (const el of document.querySelectorAll('[aria-haspopup="dialog"]')) {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        const label = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
        if (!label) continue;
        const key = label.split(" ").slice(0, 2).join(" ").toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(label);
      }
      return out.slice(0, 16);
    });
  }
  if (ids.admission) ids.payment = await firstHref(`/admissions/${ids.admission}`, new RegExp(`/receipt/(${uuid})`));
  await ctx.close();
  return ids;
}

async function runOne(browser, state, pageDef, width, theme, stateDef) {
  const tag = stateDef ? `${pageDef.name}~${stateDef.name}` : pageDef.name;
  const ctx = await browser.newContext({
    storageState: pageDef.auth === false ? undefined : state,
    viewport: { width, height: HEIGHT(width) },
    colorScheme: theme,
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  const issues = [];
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Download the React DevTools/.test(m.text())) issues.push({ kind: "console-error", severity: "fail", where: "console", detail: m.text().slice(0, 140) }); });
  page.on("pageerror", (e) => issues.push({ kind: "page-error", severity: "fail", where: "page", detail: e.message.slice(0, 140) }));
  page.on("response", (r) => {
    if (r.status() >= 500 || (r.status() === 404 && r.request().resourceType() === "document")) issues.push({ kind: "request-failed", severity: "fail", where: new URL(r.url()).pathname, detail: `HTTP ${r.status()}` });
  });
  let shot = null;
  try {
    const resp = await page.goto(`${BASE}${pageDef.url}`, { waitUntil: "load", timeout: 120_000 });
    if (resp && resp.status() >= 400) issues.push({ kind: "page-status", severity: "fail", where: pageDef.url, detail: `HTTP ${resp.status()}` });
    await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await sleep(300);
    if (stateDef) {
      if (stateDef.run) {
        await stateDef.run(page);
        await sleep(400);
        issues.push(...(await page.evaluate(inspectPage, width)));
      } else {
        const trigger = page.getByRole("button", { name: stateDef.open, exact: stateDef.exact === true }).first();
        if ((await trigger.count()) === 0) {
          issues.push({ kind: "state-not-available", severity: "note", where: stateDef.name, detail: "button not on this page" });
        } else {
          await trigger.click();
          await sleep(450);
          issues.push(...(await page.evaluate(inspectDialog, HEIGHT(width))));
          issues.push(...(await page.evaluate(inspectPage, { vw: width, scope: DIALOG_SEL })).filter((i) => i.severity === "fail").map((i) => ({ ...i, where: `pop-up: ${i.where}` })));
        }
      }
    } else {
      issues.push(...(await page.evaluate(inspectPage, width)));
      if (width < 1024 && pageDef.auth !== false) {
        const more = page.getByRole("button", { name: "More" }).first();
        if ((await more.count()) > 0 && pageDef.name === "dashboard") {
          await more.click();
          await sleep(450);
          issues.push(...(await page.evaluate(inspectDialog, HEIGHT(width))).filter((i) => i.kind !== "dialog-not-found").map((i) => ({ ...i, where: "More sheet" })));
          await page.keyboard.press("Escape");
        }
      }
    }
    const failed = issues.some((i) => i.severity === "fail");
    if (SHOTS === "all" || (SHOTS === "fail" && failed)) {
      const rel = path.join("shots", theme, tag, `${width}.jpg`);
      fs.mkdirSync(path.join(OUT, path.dirname(rel)), { recursive: true });
      await page.screenshot({ path: path.join(OUT, rel), type: "jpeg", quality: 55, fullPage: !stateDef || !!stateDef.run, timeout: 30_000 }).catch(() => {});
      shot = rel;
    }
  } catch (e) {
    issues.push({ kind: "sweep-error", severity: "fail", where: pageDef.url, detail: String(e.message).split("\n")[0].slice(0, 160) });
  }
  await ctx.close();
  return { page: tag, url: pageDef.url, width, theme, issues, shot };
}

function summarise(results) {
  // One line per (page, problem) with the widths it happens at.
  const groups = new Map();
  for (const r of results) {
    for (const i of r.issues) {
      const key = `${r.page}|${r.theme}|${i.kind}|${i.where}`;
      const g = groups.get(key) ?? { page: r.page, theme: r.theme, kind: i.kind, severity: i.severity, where: i.where, detail: i.detail, widths: [] };
      g.widths.push(r.width);
      groups.set(key, g);
    }
  }
  return [...groups.values()].sort((a, b) => (a.severity === b.severity ? a.page.localeCompare(b.page) : a.severity === "fail" ? -1 : 1));
}
const ranges = (ws) => {
  const s = [...new Set(ws)].sort((a, b) => a - b);
  return s.length > 12 ? `${s.length} widths from ${s[0]} to ${s[s.length - 1]}` : s.join(", ");
};

function writeReports(results, groups, ids, started) {
  const fails = groups.filter((g) => g.severity === "fail");
  const notes = groups.filter((g) => g.severity !== "fail");
  const pagesChecked = new Set(results.map((r) => r.page)).size;
  const failedCells = results.filter((r) => r.issues.some((i) => i.severity === "fail")).length;
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ base: BASE, mode: MODE, seed: SEED, widths: WIDTHS, themes: THEMES, ids, results, groups }, null, 2));
  const md = [
    `# Width sweep ${STAMP}`,
    "",
    `- App: ${BASE}`,
    `- Mode: ${MODE} · seed ${SEED} · ${WIDTHS.length} widths (${WIDTHS[0]}–${WIDTHS[WIDTHS.length - 1]}px) · themes ${THEMES.join(", ")}`,
    `- Pages and states checked: ${pagesChecked} · screens opened: ${results.length} · took ${Math.round((Date.now() - started) / 1000)}s`,
    `- **${failedCells} of ${results.length} screens have a failing problem.** ${fails.length} different failing problems, ${notes.length} notes.`,
    "",
    "## Failing problems",
    "",
    fails.length === 0 ? "None." : "| Page | Theme | Problem | Where | Detail | Widths |\n|---|---|---|---|---|---|",
    ...fails.map((g) => `| ${g.page} | ${g.theme} | ${g.kind} | ${g.where.replace(/\|/g, "/")} | ${g.detail.replace(/\|/g, "/")} | ${ranges(g.widths)} |`),
    "",
    "## Notes",
    "",
    notes.length === 0 ? "None." : "| Page | Theme | Problem | Where | Detail | Widths |\n|---|---|---|---|---|---|",
    ...notes.map((g) => `| ${g.page} | ${g.theme} | ${g.kind} | ${g.where.replace(/\|/g, "/")} | ${g.detail.replace(/\|/g, "/")} | ${ranges(g.widths)} |`),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "report.md"), md);

  // A contact sheet: one section per page, failing screens first.
  const byPage = new Map();
  for (const r of results) byPage.set(`${r.theme}/${r.page}`, [...(byPage.get(`${r.theme}/${r.page}`) ?? []), r]);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const sections = [...byPage.entries()]
    .sort((a, b) => b[1].filter((r) => r.issues.some((i) => i.severity === "fail")).length - a[1].filter((r) => r.issues.some((i) => i.severity === "fail")).length)
    .map(([key, rs]) => {
      const cells = rs.sort((a, b) => a.width - b.width).map((r) => {
        const bad = r.issues.some((i) => i.severity === "fail");
        const tip = r.issues.map((i) => `${i.kind}: ${i.where} ${i.detail}`).join("\n");
        return `<figure class="${bad ? "bad" : ""}" title="${esc(tip)}"><figcaption>${r.width}px${bad ? " ✗" : ""}</figcaption>${r.shot ? `<a href="${r.shot}"><img loading="lazy" src="${r.shot}" alt="${esc(key)} at ${r.width}px"></a>` : "<div class=none>no screenshot</div>"}</figure>`;
      }).join("");
      return `<section><h2>${esc(key)}</h2><div class="row">${cells}</div></section>`;
    }).join("");
  fs.writeFileSync(path.join(OUT, "report.html"), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Width sweep ${STAMP}</title><style>body{font:14px system-ui;margin:16px;background:#fafafa;color:#111}h1{font-size:18px}h2{font-size:15px;margin:24px 0 8px}.row{display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;align-items:flex-start}figure{margin:0;flex:none;border:2px solid #ddd;border-radius:6px;background:#fff;padding:4px}figure.bad{border-color:#d33}figcaption{font-size:12px;margin-bottom:4px}img{display:block;height:260px;width:auto}.none{height:60px;width:100px;font-size:12px;color:#888}</style><h1>Width sweep ${STAMP}: ${failedCells} of ${results.length} screens fail</h1><p>Hover a red tile for what is wrong. Click a tile for the full-size picture. The full list is in report.md.</p>${sections}`);
  return { fails, notes, failedCells };
}

async function main() {
  const started = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.SWEEP_CHROMIUM ? { executablePath: process.env.SWEEP_CHROMIUM } : {});
  console.log(`Sweep of ${BASE}: ${WIDTHS.length} widths × ${THEMES.length} theme(s), mode ${MODE}`);
  let state;
  try {
    state = await signIn(browser);
  } catch (e) {
    console.error("Could not sign in. Set SWEEP_EMAIL and SWEEP_PASSWORD (any values work on the stand-in backend).\n", e.message.split("\n")[0]);
    await browser.close();
    process.exit(2);
  }
  const ids = await discover(browser, state);
  console.log("Found:", ids);
  const pages = buildPages(ids);
  const tasks = [];
  const lo = WIDTHS[0], hi = WIDTHS[WIDTHS.length - 1];
  for (const theme of THEMES) for (const p of pages) for (const w of WIDTHS) {
    // Variants of a list (page 2, filtered, a month) share their layout, so they are sampled less densely.
    if (p.sparse && STATE_STEP > 0 && !(w % 100 === 0 || EDGES.includes(w) || w === lo || w === hi)) continue;
    tasks.push([p, w, theme, null]);
    const stateHere = STATE_STEP > 0 ? w % STATE_STEP === 0 || EDGES.includes(w) || w === lo || w === hi : w <= 480 || w === 1024 || w === 1440;
    if (stateHere) for (const s of p.states ?? []) tasks.push([p, w, theme, s]);
  }
  console.log(`${pages.length} pages, ${tasks.length} screens to open, ${CONCURRENCY} at a time`);
  const results = [];
  let next = 0;
  let done = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= tasks.length) return;
      const [p, w, t, s] = tasks[i];
      results.push(await runOne(browser, state, p, w, t, s));
      if (++done % 100 === 0) console.log(`  ${done}/${tasks.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await browser.close();
  const groups = summarise(results);
  const { fails, notes, failedCells } = writeReports(results, groups, ids, started);
  console.log(`\nDone in ${Math.round((Date.now() - started) / 1000)}s. ${failedCells} of ${results.length} screens fail (${fails.length} different problems, ${notes.length} notes).`);
  for (const g of fails.slice(0, 40)) console.log(`  ✗ ${g.page} [${g.theme}] ${g.kind} @ ${g.where} — ${g.detail} (${ranges(g.widths)})`);
  console.log(`Report: ${path.join(OUT, "report.md")}\nPictures: ${path.join(OUT, "report.html")}`);
  process.exit(fails.length > 0 ? 1 : 0);
}
main();

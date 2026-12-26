// Dev-mode error crawl: opens every page of the running app and reports anything the browser
// or Next.js complains about. It catches what the layout sweep and the axe check cannot:
// hydration mismatches, React warnings (keys, act, invalid DOM nesting), uncaught errors,
// failed requests, same-origin 4xx/5xx responses and the Next.js error overlay.
//
// Run it against `next dev`, because that is the only mode that prints React's warnings:
//   MOCK_URL=... node scripts/stand-in/server.mjs &
//   NEXT_PUBLIC_SUPABASE_URL=$MOCK_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand_in pnpm dev &
//   pnpm dev-errors
//
// Addresses and the sign-in come from scripts/config.mjs (BASE_URL, SWEEP_EMAIL, ...).
// Options: --widths 390,1280   --themes light,dark   --only dashboard,students   --json out.json
//          --extra /some/path,/another   (open extra paths signed in)
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD } from "./config.mjs";

const flag = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const WIDTHS = flag("widths", "390,1280").split(",").map(Number);
const THEMES = flag("themes", "light,dark").split(",");
const ONLY = flag("only", "").split(",").filter(Boolean);
const JSON_OUT = flag("json", "");
const EXTRA = flag("extra", "").split(",").filter(Boolean); // more paths to open, signed in
const SETTLE_MS = Number(flag("settle", 600));

// Messages that are not about this app. Keep this list short and explain each entry.
const IGNORED = [
  /Download the React DevTools/i, // a hint React prints once in dev
  /\[HMR\]|\[Fast Refresh\]/i, // hot reload chatter
];

const publicPages = [
  { name: "landing", url: "/" },
  { name: "login", url: "/login" },
  { name: "forgot-password", url: "/forgot-password" },
  { name: "no-access", url: "/no-access" },
];

// Pages that need a sign-in. {student} and {admission} are filled in from the lists.
const appPages = [
  { name: "dashboard", url: "/dashboard" },
  { name: "dashboard-month", url: "/dashboard?month=previous" },
  { name: "students", url: "/students" },
  { name: "students-search", url: "/students?q=a" },
  { name: "student", url: "/students/{student}" },
  { name: "student-payments", url: "/students/{student}?tab=payments" },
  { name: "student-documents", url: "/students/{student}?tab=documents" },
  { name: "student-education", url: "/students/{student}?tab=education" },
  { name: "admissions", url: "/admissions" },
  { name: "admissions-page-2", url: "/admissions?page=2" },
  { name: "admission", url: "/admissions/{admission}" },
  { name: "next-year", url: "/admissions/{admission}/next-year" },
  { name: "voucher", url: "/admissions/{admission}/voucher" },
  { name: "statement", url: "/admissions/{admission}/statement" },
  { name: "enrolment-new", url: "/enrolments/new" },
  { name: "enrolment-drafts", url: "/enrolments/drafts" },
  { name: "ledger", url: "/ledger" },
  { name: "payments", url: "/payments" },
  { name: "reports", url: "/reports" },
  { name: "audit", url: "/audit" },
  { name: "problems", url: "/problems" },
  { name: "admission form", url: "/admission-form?admission=00000000-0000-4000-8000-000000000200" },
  { name: "backup", url: "/backup" },
  { name: "settings", url: "/settings" },
  { name: "team", url: "/team" },
  { name: "change-password", url: "/change-password" },
  { name: "not-found", url: "/this-page-does-not-exist", expectStatus: 404 },
];

const keep = (list) => (ONLY.length ? list.filter((p) => ONLY.includes(p.name)) : list);

const findings = new Map(); // key -> { kind, message, where: Set }
const record = (kind, message, where) => {
  const clean = message.replace(/\s+/g, " ").trim().slice(0, 400);
  if (IGNORED.some((re) => re.test(clean))) return;
  const key = `${kind}|${clean}`;
  const entry = findings.get(key) ?? { kind, message: clean, where: new Set() };
  entry.where.add(where);
  findings.set(key, entry);
};

async function signIn(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
  await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60_000 });
  const state = await context.storageState();
  await context.close();
  return state;
}

async function firstHref(browser, state, listUrl, prefix) {
  const context = await browser.newContext({ storageState: state });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}${listUrl}`, { waitUntil: "networkidle" });
  const href = await page
    .locator(`a[href^="${prefix}"]`)
    .evaluateAll((els, p) => els.map((e) => e.getAttribute("href")).find((h) => h && new RegExp(`^${p}[0-9a-f-]{36}$`).test(h)) ?? null, prefix)
    .catch(() => null);
  await context.close();
  return href ? href.slice(prefix.length) : null;
}

async function visit(browser, state, def, url, width, theme) {
  const where = `${def.name} @${width} ${theme}`;
  const context = await browser.newContext({
    storageState: state ?? undefined,
    viewport: { width, height: width < 600 ? 800 : 900 },
    colorScheme: theme,
  });
  const page = await context.newPage();
  page.on("console", (msg) => {
    const type = msg.type();
    if (type !== "error" && type !== "warning") return;
    // A failed request also logs "Failed to load resource"; the response listener below has the URL.
    if (/Failed to load resource/i.test(msg.text())) return;
    record(type === "error" ? "console error" : "console warning", msg.text(), where);
  });
  page.on("pageerror", (err) => record("uncaught error", err.message, where));
  page.on("requestfailed", (req) => {
    const reason = req.failure()?.errorText ?? "failed";
    if (/ERR_ABORTED/.test(reason)) return; // navigation away or a cancelled prefetch
    record("request failed", `${req.method()} ${new URL(req.url()).pathname} (${reason})`, where);
  });
  page.on("response", (res) => {
    const u = new URL(res.url());
    if (u.origin !== new URL(BASE_URL).origin || res.status() < 400) return;
    if (res.request().isNavigationRequest() && res.status() === (def.expectStatus ?? 0)) return;
    record("bad response", `${res.status()} ${res.request().method()} ${u.pathname}`, where);
  });
  try {
    const res = await page.goto(`${BASE_URL}${url}`, { waitUntil: "networkidle", timeout: 90_000 });
    await page.waitForTimeout(SETTLE_MS);
    if (def.expectStatus && res?.status() !== def.expectStatus) {
      record("wrong status", `expected ${def.expectStatus}, got ${res?.status()} for ${url}`, where);
    }
    // The dev overlay shows a portal when Next catches an error.
    const overlay = await page.locator("nextjs-portal").first().evaluate((el) => {
      const root = el.shadowRoot;
      const text = root?.querySelector("[data-nextjs-dialog-content], [data-nextjs-dialog]")?.textContent ?? "";
      return text.trim().slice(0, 300);
    }).catch(() => "");
    if (overlay) record("Next.js error overlay", overlay, where);
  } catch (e) {
    record("did not load", `${url}: ${String(e.message).split("\n")[0]}`, where);
  }
  await context.close();
}

const browser = await chromium.launch();
let visits = 0;
try {
  const state = await signIn(browser);
  const student = await firstHref(browser, state, "/students", "/students/");
  const admission = await firstHref(browser, state, "/admissions", "/admissions/");
  if (!student) record("setup", "no student link found on /students; student pages were skipped", "setup");
  if (!admission) record("setup", "no admission link found on /admissions; admission pages were skipped", "setup");
  const fill = (u) => u.replace("{student}", student ?? "").replace("{admission}", admission ?? "");
  const usable = (d) => !(d.url.includes("{student}") && !student) && !(d.url.includes("{admission}") && !admission);

  const jobs = [
    ...keep(publicPages).map((d) => ({ d, state: null })),
    ...keep(appPages).filter(usable).map((d) => ({ d, state })),
    ...EXTRA.map((url) => ({ d: { name: url, url }, state })),
  ];
  for (const { d, state: s } of jobs) {
    for (const theme of THEMES) {
      for (const width of WIDTHS) {
        await visit(browser, s, d, fill(d.url), width, theme);
        visits += 1;
      }
    }
    process.stdout.write(`${d.name} `);
  }
  process.stdout.write("\n");
} finally {
  await browser.close();
}

const list = [...findings.values()].sort((a, b) => a.kind.localeCompare(b.kind));
console.log(`\n${visits} page visits, ${list.length} distinct problem${list.length === 1 ? "" : "s"}.`);
for (const f of list) {
  const places = [...f.where];
  console.log(`\n[${f.kind}] ${f.message}\n  on ${places.slice(0, 6).join("; ")}${places.length > 6 ? `; and ${places.length - 6} more` : ""}`);
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(list.map((f) => ({ ...f, where: [...f.where] })), null, 2));
process.exit(list.length ? 1 : 0);

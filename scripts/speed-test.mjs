/**
 * How fast does each page load, on different connections, with and without data?
 *
 * Signs in once, then opens every signed-in page from a cold browser cache under each connection profile (and again
 * with the cache warm, on the faster ones). For every load it records, in milliseconds from the start of the
 * navigation: when the server answered (TTFB), the first thing drawn (FCP), when the page title showed, the largest
 * thing drawn (LCP), and when the last grey placeholder went away (data). It also records how much was downloaded
 * and how far the page moved while loading (layout shift).
 *
 * The amount of data comes from how the stand-in backend was started (ROWS=0 empty, ROWS=60, ROWS=1500), so run it once
 * per data size and give each run a label:
 *
 *   node scripts/speed-test.mjs --label empty --profiles wifi,4g,slow4g,3g --db-delay 80
 *   node scripts/speed-test.mjs --report            (prints one table from every saved run)
 *
 * --db-delay is the extra time the stand-in takes for every data request, standing in for the distance to the real
 * database. Needs the production build running (pnpm start) and the stand-in (see docs/06-testing.md).
 */
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD, MOCK_URL } from "./config.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : process.argv[i + 1]; };
const OUT = arg("out", "/tmp/rc/speed");
mkdirSync(OUT, { recursive: true });

// Down and up are in kilobits per second, latency is the round trip in ms. cpu slows the processor to mimic a phone.
const PROFILES = {
  wifi: { label: "Fast Wi-Fi", down: 0, up: 0, rtt: 0, cpu: 1, warm: true },
  "4g": { label: "Good 4G", down: 10000, up: 4000, rtt: 40, cpu: 1, warm: true },
  slow4g: { label: "Slow 4G, mid phone", down: 1600, up: 750, rtt: 150, cpu: 4, warm: true },
  "3g": { label: "3G, mid phone", down: 1600, up: 750, rtt: 562, cpu: 4, warm: false },
};

const PAGES = [
  ["dashboard", "/dashboard"], ["admissions", "/admissions"], ["payments", "/payments"], ["students", "/students"],
  ["ledger", "/ledger"], ["reports", "/reports"], ["audit", "/audit"], ["settings", "/settings"], ["team", "/team"],
  ["problems", "/problems"], ["drafts", "/enrolments/drafts"], ["new enrolment", "/enrolments/new"],
  ["admission", "/admissions/00000000-0000-4000-8000-000000000200"],
];

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length === 0 ? null : s[Math.floor(s.length / 2)]; };
const delay = (ms) => fetch(`${MOCK_URL}/__control/delay/${ms}`);

if (process.argv.includes("--report")) {
  const runs = readdirSync(OUT).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync(`${OUT}/${f}`, "utf8")));
  const labels = [...new Set(runs.map((r) => r.label))];
  const fmt = (v) => (v === null || v === undefined ? "-" : v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`);
  let md = "";
  for (const mode of ["cold", "warm"]) {
    md += `\n### ${mode === "cold" ? "First visit (nothing cached)" : "Second visit (cached)"}: time until the page title shows / until all data is in\n\n`;
    const profs = [...new Set(runs.filter((r) => r.mode === mode).map((r) => r.profile))];
    for (const prof of profs) {
      md += `**${PROFILES[prof].label}**\n\n| Page | ${labels.map((l) => `${l} title | ${l} data`).join(" | ")} |\n|---|${labels.map(() => "---|---|").join("")}\n`;
      for (const [name] of PAGES) {
        const cells = labels.map((l) => {
          const r = runs.find((x) => x.label === l && x.profile === prof && x.mode === mode && x.page === name);
          return r ? `${fmt(r.title)} | ${fmt(r.data)}` : "- | -";
        });
        md += `| ${name} | ${cells.join(" | ")} |\n`;
      }
      md += "\n";
    }
  }
  md += "\n### Download size and layout shift (first visit, Fast Wi-Fi)\n\n| Page | " + labels.map((l) => `${l} KB | ${l} requests | ${l} shift`).join(" | ") + " |\n|---|" + labels.map(() => "---|---|---|").join("") + "\n";
  for (const [name] of PAGES) {
    const cells = labels.map((l) => {
      const r = runs.find((x) => x.label === l && x.profile === "wifi" && x.mode === "cold" && x.page === name);
      return r ? `${Math.round(r.kb)} | ${r.requests} | ${r.cls.toFixed(3)}` : "- | - | -";
    });
    md += `| ${name} | ${cells.join(" | ")} |\n`;
  }
  writeFileSync(`${OUT}/report.md`, md);
  console.log(md);
  process.exit(0);
}

const label = arg("label", "data");
const profiles = arg("profiles", "wifi,4g,slow4g,3g").split(",");
const only = arg("pages", "").split(",").filter(Boolean);
const dbDelay = Number(arg("db-delay", "80"));
const timeout = 90000;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();
await delay(0);
await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(/dashboard/);
await page.waitForLoadState("networkidle");

await page.addInitScript(() => {
  const s = (window.__speed = { fcp: null, lcp: null, cls: 0, title: null, data: null });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") s.fcp = e.startTime; }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) s.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) s.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  let calm = null;
  const tick = () => {
    const now = performance.now();
    if (s.title === null && document.querySelector("main h1, h1")) s.title = now;
    if (s.title !== null && s.data === null) {
      const waiting = document.querySelectorAll(".animate-pulse, [role=status][aria-label^=Loading]").length;
      if (waiting === 0) { calm ??= now; if (now - calm > 250) s.data = calm; } else calm = null;
    }
    if (s.data === null) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

// The student page needs a real id; take it from the admission page.
await page.goto(`${BASE_URL}${PAGES.at(-1)[1]}`, { waitUntil: "networkidle" });
const studentHref = await page.evaluate(() => document.querySelector('main a[href^="/students/"]')?.getAttribute("href") ?? null);
const pages = [...PAGES];
if (studentHref) pages.push(["student", studentHref]);
const wanted = only.length ? pages.filter(([n]) => only.includes(n)) : pages;

const cdp = await context.newCDPSession(page);
const results = [];
for (const prof of profiles) {
  const p = PROFILES[prof];
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: p.rtt,
    downloadThroughput: p.down === 0 ? -1 : (p.down * 1000) / 8,
    uploadThroughput: p.up === 0 ? -1 : (p.up * 1000) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
  await delay(prof === "wifi" ? 0 : dbDelay);
  for (const mode of p.warm ? ["cold", "warm"] : ["cold"]) {
    for (const [name, path] of wanted) {
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: mode === "cold" });
      if (mode === "cold") await cdp.send("Network.clearBrowserCache");
      const load = async () => {
        await page.goto("about:blank");
        await page.goto(`${BASE_URL}${path}`, { waitUntil: "commit", timeout });
        await page.waitForFunction(() => window.__speed?.data !== null, null, { timeout, polling: 100 });
        await page.waitForLoadState("load", { timeout }).catch(() => {});
        return page.evaluate(() => {
          const nav = performance.getEntriesByType("navigation")[0];
          const res = performance.getEntriesByType("resource");
          const bytes = [nav, ...res].reduce((a, e) => a + (e.transferSize || 0), 0);
          return { ...window.__speed, ttfb: nav.responseStart, kb: bytes / 1024, requests: res.length + 1, jsKb: res.filter((e) => e.name.endsWith(".js") || e.name.includes(".js?")).reduce((a, e) => a + (e.transferSize || 0), 0) / 1024 };
        });
      };
      try {
        if (mode === "warm") await load(); // fill the cache
        else if (prof === "wifi") await load(); // first-ever run compiles nothing in a build, but warms the server
        if (mode === "cold") { await cdp.send("Network.clearBrowserCache"); }
        const runs = [];
        for (let i = 0; i < (["wifi", "4g"].includes(prof) ? 3 : 1); i++) {
          if (mode === "cold") await cdp.send("Network.clearBrowserCache");
          runs.push(await load());
        }
        const pick = (k) => median(runs.map((r) => r[k]).filter((v) => v !== null));
        const row = { label, profile: prof, mode, page: name, ttfb: pick("ttfb"), fcp: pick("fcp"), title: pick("title"), lcp: pick("lcp"), data: pick("data"), kb: pick("kb"), jsKb: pick("jsKb"), requests: pick("requests"), cls: pick("cls") };
        results.push(row);
        console.log(`${label.padEnd(8)} ${prof.padEnd(7)} ${mode.padEnd(4)} ${name.padEnd(14)} ttfb ${String(Math.round(row.ttfb)).padStart(5)}  fcp ${String(Math.round(row.fcp ?? 0)).padStart(5)}  title ${String(Math.round(row.title ?? 0)).padStart(5)}  lcp ${String(Math.round(row.lcp ?? 0)).padStart(5)}  data ${String(Math.round(row.data ?? 0)).padStart(5)} ms  ${String(Math.round(row.kb)).padStart(5)} KB (js ${Math.round(row.jsKb)})  ${row.requests} req  shift ${row.cls.toFixed(3)}`);
      } catch (e) {
        console.log(`${label.padEnd(8)} ${prof.padEnd(7)} ${mode.padEnd(4)} ${name.padEnd(14)} FAILED ${String(e.message).split("\n")[0]}`);
      }
    }
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await delay(0);
}
const file = `${OUT}/${label}-${profiles.join("+")}.json`;
writeFileSync(file, JSON.stringify(results));
await browser.close();
console.log(`saved ${file}`);

/**
 * Accessibility check: runs axe (WCAG 2.0, 2.1 and 2.2 level A and AA, plus its best-practice rules)
 * on every page, at a phone width and a desktop width, in light and dark.
 *
 *   BASE_URL=http://localhost:3000 node scripts/a11y-check.mjs [--widths 390,1280] [--themes light,dark]
 *
 * Needs the app running and a sign-in that works (the stand-in accepts any). Exits 1 when anything
 * is found, so CI fails. Each problem is listed once per page with how many elements it touches.
 */
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { BASE_URL as BASE, LOGIN_EMAIL as EMAIL, LOGIN_PASSWORD as PASSWORD } from "./config.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const WIDTHS = arg("widths", "390,1280").split(",").map(Number);
const THEMES = arg("themes", "light,dark").split(",");
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

const browser = await chromium.launch(process.env.SWEEP_CHROMIUM ? { executablePath: process.env.SWEEP_CHROMIUM } : {});
let problems = 0;
try {
  const signInCtx = await browser.newContext();
  const sp = await signInCtx.newPage();
  await sp.goto(`${BASE}/login`, { waitUntil: "load" });
  await sp.getByLabel(/email/i).fill(EMAIL);
  await sp.getByLabel(/password/i).fill(PASSWORD);
  await Promise.all([sp.waitForURL(/\/dashboard/, { timeout: 120_000 }), sp.getByRole("button", { name: /sign in/i }).click()]);
  const state = await signInCtx.storageState();

  const firstHref = async (url, re) => {
    await sp.goto(`${BASE}${url}`, { waitUntil: "load" });
    const hrefs = await sp.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    return hrefs.map((h) => h?.match(re)?.[1]).find(Boolean) ?? null;
  };
  const student = await firstHref("/students", new RegExp(`^/students/(${uuid})`));
  const admission = await firstHref("/admissions", new RegExp(`^/admissions/(${uuid})`));

  const pages = [
    ["landing", "/", false],
    ["login", "/login", false],
    ["forgot-password", "/forgot-password", false],
    ["dashboard", "/dashboard"],
    ["admissions", "/admissions"],
    ["students", "/students"],
    ["payments", "/payments"],
    ["ledger", "/ledger"],
    ["reports", "/reports"],
    ["team", "/team"],
    ["settings", "/settings"],
    ["backup", "/backup"],
    ["audit", "/audit"],
    ["problems", "/problems"],
    ["admission form", "/admission-form?admission=00000000-0000-4000-8000-000000000200"],
    ["enrolment-new", "/enrolments/new"],
    ["enrolment-drafts", "/enrolments/drafts"],
    ["change-password", "/change-password"],
    ["no-access", "/no-access"],
    ...(student ? [["student", `/students/${student}`]] : []),
    ...(admission ? [["admission", `/admissions/${admission}`]] : []),
  ];

  console.log(`Checking ${pages.length} pages x ${WIDTHS.length} widths x ${THEMES.length} themes`);
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      // Reduced motion shows the finished state, so a fade-in that is half done is not read as low contrast.
      const ctx = await browser.newContext({ storageState: state, colorScheme: theme, reducedMotion: "reduce", viewport: { width, height: 900 } });
      const page = await ctx.newPage();
      for (const [name, url, auth = true] of pages) {
        if (!auth) {
          // Public pages are checked signed out, as a visitor sees them.
          await ctx.clearCookies();
        }
        await page.goto(`${BASE}${url}`, { waitUntil: "networkidle", timeout: 120_000 });
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .analyze();
        for (const v of result.violations) {
          problems++;
          const sample = v.nodes[0]?.target?.join(" ") ?? "";
          console.log(`  [${v.impact}] ${name} @${width} ${theme}: ${v.id} (${v.nodes.length}) ${v.help}\n      e.g. ${sample.slice(0, 140)}`);
        }
        if (!auth) await ctx.storageState().catch(() => {});
        if (!auth) {
          // Sign back in for the pages after this one.
          await ctx.addCookies(state.cookies);
        }
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(problems === 0 ? "Accessibility check passed: nothing found." : `Accessibility check found ${problems} problem(s).`);
process.exit(problems === 0 ? 0 : 1);

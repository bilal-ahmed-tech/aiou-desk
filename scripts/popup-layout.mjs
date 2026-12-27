/**
 * Does the page move when a dialog opens or closes?
 *
 * At phone, tablet and desktop widths (desktop ones with visible scrollbars, which is where opening a
 * dialog can make the page jump sideways), this opens and closes a dialog while recording, every frame, the
 * scroll position, page and content width, and where the title and the header's right edge sit. Any change
 * over half a pixel is reported as a jump and the script exits with an error.
 *
 *   node scripts/popup-layout.mjs
 *
 * Needs the app and the stand-in backend (see docs/06-testing.md).
 */
import { chromium } from "@playwright/test";
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD } from "./config.mjs";
const browser = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
let bad = 0;
for (const [w, h] of [[360,740],[390,844],[768,1024],[1024,420],[1280,420],[1920,500],[2500,600]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 });
  const page = await ctx.newPage();
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.getByLabel(/email/i).fill(LOGIN_EMAIL);
  await page.getByLabel(/password/i).fill(LOGIN_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/dashboard/);
  await page.goto(`${BASE_URL}/admissions/00000000-0000-4000-8000-000000000200`, { waitUntil: "load" });
  const trigger = page.getByRole("button", { name: /Edit details|Add AIOU student ID/ });
  await trigger.waitFor({ timeout: 60000 });
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.__s = [];
    const snap = () => {
      const q = (s) => document.querySelector(s)?.getBoundingClientRect();
      const m = document.querySelector("main h1")?.getBoundingClientRect();
      const hd = document.querySelector("header")?.getBoundingClientRect();
      window.__s.push({ y: scrollY, h1x: m?.x, h1y: m?.top, hx: hd?.x, hw: hd?.width, cw: document.documentElement.getBoundingClientRect().width, mw: document.querySelector('main').getBoundingClientRect().width, rx: [...document.querySelectorAll('header button, header a')].reduce((m,e)=>Math.max(m,e.getBoundingClientRect().right),0) });
    };
    window.__run = true;
    const t = () => { snap(); if (window.__run) requestAnimationFrame(t); };
    requestAnimationFrame(t);
  });
  await page.waitForTimeout(200);
  await trigger.click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(400);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.waitForTimeout(400);
  const s = await page.evaluate(() => { window.__run = false; return window.__s.slice(2); });
  const spread = (k) => Math.max(...s.map((r) => r[k])) - Math.min(...s.map((r) => r[k]));
  const r = { y: spread("y"), h1x: spread("h1x"), h1y: spread("h1y"), hx: spread("hx"), hw: spread("hw"), cw: spread("cw"), mw: spread("mw"), rx: spread("rx") };
  const fail = Object.values(r).some((v) => v > 0.5);
  if (fail) bad++;
  console.log(`${String(w).padStart(5)}px  frames ${s.length}  movement(px) scroll ${r.y} title-x ${r.h1x} title-y ${r.h1y} header-x ${r.hx} header-w ${r.hw} page-w ${r.cw} main-w ${r.mw} header-right ${r.rx}  ${fail ? "JUMP" : "ok"}`);
  await ctx.close();
}
await browser.close();
process.exit(bad ? 1 : 0);

/**
 * Browser test for the photo shrinking in the upload box. It opens the student's Documents tab,
 * chooses files in the Upload document pop-up and checks what the box does with each one:
 * a big photo is shrunk to WebP, a small photo and a PDF are left alone, a file that is not allowed
 * is refused, and a photo over the 25 MB limit is refused.
 *
 *   BASE_URL=http://localhost:3000 node scripts/compress-e2e.mjs
 *
 * Needs the app running against the stand-in backend (any sign-in works there).
 */
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EMAIL = process.env.SWEEP_EMAIL ?? "owner@example.com";
const PASSWORD = process.env.SWEEP_PASSWORD ?? "stand-in-password";
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

let failures = 0;
const check = (ok, text) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${text}`);
};

const browser = await chromium.launch(process.env.SWEEP_CHROMIUM ? { executablePath: process.env.SWEEP_CHROMIUM } : {});
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto(`${BASE}/login`, { waitUntil: "load" });
  await page.getByLabel(/email/i).fill(EMAIL);
  await page.getByLabel(/password/i).fill(PASSWORD);
  await Promise.all([page.waitForURL(/\/dashboard/, { timeout: 120_000 }), page.getByRole("button", { name: /sign in/i }).click()]);

  await page.goto(`${BASE}/students`, { waitUntil: "load" });
  const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  const id = hrefs.map((h) => h?.match(new RegExp(`^/students/(${uuid})`))?.[1]).find(Boolean);
  if (!id) throw new Error("no student found to test with");

  // Makes a photo of the given size inside the browser: a busy picture, so it does not compress to nothing.
  const makePhoto = (width, height, quality) =>
    page.evaluate(
      async ([w, h, q]) => {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext("2d");
        const grad = c.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, "#d9e2f3");
        grad.addColorStop(1, "#f6e7c9");
        c.fillStyle = grad;
        c.fillRect(0, 0, w, h);
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 6000; i++) {
          c.fillStyle = `hsl(${Math.floor(rnd() * 360)} 40% ${30 + Math.floor(rnd() * 50)}%)`;
          c.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 60, 6 + rnd() * 60);
        }
        c.fillStyle = "#111";
        c.font = `${Math.round(h / 12)}px sans-serif`;
        c.fillText("CNIC 35202-1234567-1", w * 0.1, h * 0.5);
        const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", q));
        const buf = new Uint8Array(await blob.arrayBuffer());
        let s = "";
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        return btoa(s);
      },
      [width, height, quality],
    ).then((b64) => Buffer.from(b64, "base64"));

  const open = async () => {
    await page.goto(`${BASE}/students/${id}?tab=documents`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Upload document" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    return dialog;
  };

  // 1. A big phone photo is shrunk to WebP and stays in proportion.
  {
    const dialog = await open();
    const big = await makePhoto(4000, 3000, 0.95);
    await dialog.locator('input[type="file"]').setInputFiles({ name: "cnic front.jpeg", mimeType: "image/jpeg", buffer: big });
    await dialog.getByRole("status").waitFor({ timeout: 30_000 });
    const note = await dialog.getByRole("status").innerText();
    check(/made smaller/i.test(note), `big photo: shows a saving note ("${note}")`);
    check(await dialog.getByText("cnic front.webp").first().isVisible(), "big photo: the name now ends in .webp");
    const dims = await dialog.locator("img[alt^='Preview of']").evaluate((img) => ({ w: img.naturalWidth, h: img.naturalHeight }));
    check(dims.w === 2000 && dims.h === 1500, `big photo: scaled to 2000 x 1500 (got ${dims.w} x ${dims.h})`);
    const [, amount, unit] = note.match(/to ([\d.]+) (KB|MB)/) ?? [];
    const after = Number(amount) * (unit === "MB" ? 1024 : 1);
    check(big.length > 1.5 * 1024 * 1024 && after < 700, `big photo: ${(big.length / 1048576).toFixed(1)} MB became about ${Math.round(after)} KB`);
  }

  // 2. A small photo is left alone.
  {
    const dialog = await open();
    const small = await makePhoto(500, 400, 0.5);
    await dialog.locator('input[type="file"]').setInputFiles({ name: "small.jpg", mimeType: "image/jpeg", buffer: small });
    await dialog.getByText("small.jpg").first().waitFor();
    check((await dialog.getByRole("status").count()) === 0 && small.length < 150 * 1024, "small photo: left untouched, no note");
  }

  // 3. A PDF is left alone.
  {
    const dialog = await open();
    const pdf = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
    await dialog.locator('input[type="file"]').setInputFiles({ name: "challan.pdf", mimeType: "application/pdf", buffer: pdf });
    await dialog.getByText("challan.pdf").first().waitFor();
    check((await dialog.getByRole("status").count()) === 0, "pdf: kept as a PDF, no note");
  }

  // 4. A file type that is not allowed is refused.
  {
    const dialog = await open();
    await dialog.locator('input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
    await dialog.getByRole("alert").waitFor();
    check(/not supported/i.test(await dialog.getByRole("alert").innerText()), "text file: refused with a clear message");
  }

  // 5. A photo over 25 MB is refused instead of freezing the phone.
  {
    const dialog = await open();
    await dialog.locator('input[type="file"]').setInputFiles({ name: "huge.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(26 * 1024 * 1024) });
    await dialog.getByRole("alert").waitFor();
    check(/too large/i.test(await dialog.getByRole("alert").innerText()), "26 MB photo: refused as too large");
  }

  // 6. A broken "photo" does not crash: the original goes through and the server decides.
  {
    const dialog = await open();
    await dialog.locator('input[type="file"]').setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(300 * 1024, 7) });
    await dialog.getByText("broken.jpg").first().waitFor({ timeout: 15_000 });
    check((await dialog.getByRole("status").count()) === 0, "broken photo: no crash, original kept");
  }

  check(errors.length === 0, `no console or page errors (${errors.slice(0, 2).join(" | ")})`);
} finally {
  await browser.close();
}
console.log(failures === 0 ? "All compression checks passed." : `${failures} compression check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

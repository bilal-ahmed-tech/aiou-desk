import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else out.push(path);
  }
  return out;
}

const SOURCE = files("src").filter((f) => /\.(ts|tsx)$/.test(f));

describe("server actions check who is calling", () => {
  const actionFiles = SOURCE.filter((f) =>
    readFileSync(f, "utf8").trimStart().startsWith('"use server"'),
  );

  it("finds the action files", () => {
    expect(actionFiles.length).toBeGreaterThan(10);
  });

  it("calls a guard in every exported action, except the sign-in pages", () => {
    const missing: string[] = [];
    for (const file of actionFiles) {
      // The sign-in and recovery pages are public by design. Recovery is guarded by single-use codes and a lockout.
      if (file.includes(`${join("app", "login")}`) || file.includes(`${join("app", "forgot-password")}`)) continue;
      const parts = readFileSync(file, "utf8")
        .split(/\n(?=export async function )/)
        .slice(1);
      for (const part of parts) {
        const name = /export async function (\w+)/.exec(part)?.[1] ?? "?";
        if (!/require(Active)?User|requireOwner|getClaims|getCurrentUser/.test(part.slice(0, 1200))) {
          missing.push(`${file}: ${name}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("route handlers check who is calling", () => {
  const routes = SOURCE.filter((f) => f.endsWith("route.ts"));

  it("finds the routes", () => {
    expect(routes.length).toBeGreaterThanOrEqual(5);
  });

  it("sign-in, a secret, or the owner role is checked in every route", () => {
    // The health check is open on purpose and returns nothing but "ok".
    const OPEN = ["src/app/api/health/route.ts"];
    const missing = routes.filter(
      (f) =>
        !OPEN.some((o) => f.endsWith(o)) &&
        !/getClaims|getCurrentUser|CRON_SECRET|requireActiveUser/.test(readFileSync(f, "utf8")),
    );
    expect(missing).toEqual([]);
  });
});

describe("the source does not do risky things", () => {
  it("never writes raw HTML or evaluates text, except the one reviewed JSON-LD component", () => {
    const hits = SOURCE.filter((f) =>
      /dangerouslySetInnerHTML|\beval\(|new Function\(/.test(readFileSync(f, "utf8")),
    );
    expect(hits.map((f) => f.replace(/\\/g, "/").replace(/^.*\/src\//, "src/"))).toEqual([
      "src/components/seo/json-ld.tsx",
    ]);
  });

  it("escapes < in the one place that writes raw HTML, so structured data cannot close its tag", () => {
    const file = SOURCE.find((f) => f.replace(/\\/g, "/").endsWith("src/components/seo/json-ld.tsx"));
    expect(file).toBeDefined();
    const text = readFileSync(file as string, "utf8");
    expect(text).toContain(".replace(/</g, \"\\\\u003c\")");
    // Only the JSON text of a fixed object goes in: no props named html, no children.
    expect(text).not.toMatch(/__html:\s*(?:html|children|props)/);
  });

  it("opens every new-tab link with noopener", () => {
    const bad: string[] = [];
    for (const f of SOURCE) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(/target="_blank"/g)) {
        const around = text.slice(Math.max(0, m.index - 200), m.index + 200);
        if (!/rel="[^"]*noopener/.test(around)) bad.push(f);
      }
    }
    expect(bad).toEqual([]);
  });

  it("keeps secret keys out of client code", () => {
    const clientFiles = SOURCE.filter((f) =>
      readFileSync(f, "utf8").trimStart().startsWith('"use client"'),
    );
    const leaks = clientFiles.filter((f) =>
      /SERVICE_ROLE|CRON_SECRET|GOOGLE_SERVICE_ACCOUNT/.test(readFileSync(f, "utf8")),
    );
    expect(leaks).toEqual([]);
  });
});

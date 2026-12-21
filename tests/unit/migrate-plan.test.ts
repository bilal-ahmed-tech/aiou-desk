import { describe, expect, it } from "vitest";
import { parseApplied, planMigrations } from "../../scripts/migrate-plan.mjs";

const FILES = ["0001_foundation.sql", "0002_students.sql", "0003_payments.sql", "README.md"];

describe("parseApplied", () => {
  it("finds names in a table, JSON or CSV", () => {
    const table = " version \n---------\n 0001_foundation\n 0002_students\n";
    const json = '{"rows":[{"version":"0001_foundation"},{"version":"0002_students"}]}';
    const csv = "version\n0001_foundation\n0002_students\n";
    for (const out of [table, json, csv]) {
      expect([...parseApplied(out)].sort()).toEqual(["0001_foundation", "0002_students"]);
    }
  });
  it("returns nothing for an empty result", () => {
    expect(parseApplied("").size).toBe(0);
    expect(parseApplied('{"rows":[]}').size).toBe(0);
  });
});

describe("planMigrations", () => {
  it("runs everything on a fresh database, in order, ignoring non-SQL files", () => {
    const plan = planMigrations([...FILES].reverse(), new Set());
    expect(plan.pending).toEqual(["0001_foundation.sql", "0002_students.sql", "0003_payments.sql"]);
    expect(plan.blocked).toEqual([]);
  });
  it("runs only the missing ones", () => {
    const plan = planMigrations(FILES, new Set(["0001_foundation", "0002_students"]));
    expect(plan.pending).toEqual(["0003_payments.sql"]);
  });
  it("has nothing to do when everything is applied", () => {
    const plan = planMigrations(
      FILES,
      new Set(["0001_foundation", "0002_students", "0003_payments"]),
    );
    expect(plan.pending).toEqual([]);
    expect(plan.unknown).toEqual([]);
  });
  it("blocks a missing migration that sorts before an applied one", () => {
    const plan = planMigrations(FILES, new Set(["0001_foundation", "0003_payments"]));
    expect(plan.pending).toEqual(["0002_students.sql"]);
    expect(plan.blocked).toEqual(["0002_students.sql"]);
  });
  it("reports names in the database that have no file", () => {
    const plan = planMigrations(FILES, new Set(["0001_foundation", "0099_hand_made"]));
    expect(plan.unknown).toEqual(["0099_hand_made"]);
    expect(plan.pending).toEqual(["0002_students.sql", "0003_payments.sql"]);
  });
});

import { describe, expect, it } from "vitest";
import { isDue, isFrequency, parseSheetId } from "@/lib/backup-schedule";
import { tableToJson } from "@/lib/backup";

const NOW = new Date("2026-12-10T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const HOUR = 3_600_000;

describe("isDue", () => {
  it("never runs when off", () => expect(isDue("off", null, NOW)).toBe(false));
  it("runs the first time", () => expect(isDue("daily", null, NOW)).toBe(true));
  it("waits for the chosen gap", () => {
    expect(isDue("hourly", ago(20 * 60_000), NOW)).toBe(false);
    expect(isDue("hourly", ago(HOUR), NOW)).toBe(true);
    expect(isDue("daily", ago(23 * HOUR), NOW)).toBe(false);
    expect(isDue("daily", ago(24 * HOUR), NOW)).toBe(true);
    expect(isDue("weekly", ago(6 * 24 * HOUR), NOW)).toBe(false);
    expect(isDue("weekly", ago(7 * 24 * HOUR), NOW)).toBe(true);
  });
  it("is not skipped by a trigger that is a few minutes early", () => {
    expect(isDue("hourly", ago(HOUR - 3 * 60_000), NOW)).toBe(true);
  });
  it("runs again when the saved time is unreadable", () => expect(isDue("daily", "nonsense", NOW)).toBe(true));
});

describe("parseSheetId", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
  it("reads the id from a full link", () =>
    expect(parseSheetId(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`)).toBe(id));
  it("accepts the bare id", () => expect(parseSheetId(` ${id} `)).toBe(id));
  it("refuses anything else", () => {
    expect(parseSheetId("https://example.com")).toBeNull();
    expect(parseSheetId("short")).toBeNull();
  });
});

describe("isFrequency and tableToJson", () => {
  it("knows the four choices", () => {
    expect(["off", "hourly", "daily", "weekly"].every(isFrequency)).toBe(true);
    expect(isFrequency("monthly")).toBe(false);
  });
  it("writes one object per row keyed by column", () => {
    expect(JSON.parse(tableToJson(["a", "b"], [[1, null]]))).toEqual([{ a: 1, b: null }]);
  });
});

import { describe, expect, it } from "vitest";
import { backupView, formatStorage, storageView, timeAgo } from "@/lib/system-status";

const NOW = new Date("2026-12-19T10:00:00.000Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const MB = 1024 * 1024;

describe("timeAgo", () => {
  it("reads naturally from seconds to months", () => {
    expect(timeAgo(ago(20_000), NOW)).toBe("just now");
    expect(timeAgo(ago(MIN), NOW)).toBe("1 minute ago");
    expect(timeAgo(ago(45 * MIN), NOW)).toBe("45 minutes ago");
    expect(timeAgo(ago(HOUR), NOW)).toBe("1 hour ago");
    expect(timeAgo(ago(5 * HOUR), NOW)).toBe("5 hours ago");
    expect(timeAgo(ago(30 * HOUR), NOW)).toBe("yesterday");
    expect(timeAgo(ago(4 * DAY), NOW)).toBe("4 days ago");
    expect(timeAgo(ago(21 * DAY), NOW)).toBe("3 weeks ago");
    expect(timeAgo(ago(90 * DAY), NOW)).toBe("3 months ago");
  });
  it("never says a negative time, and survives junk", () => {
    expect(timeAgo(new Date(NOW.getTime() + HOUR), NOW)).toBe("just now");
    expect(timeAgo("not a date", NOW)).toBe("just now");
  });
});

describe("formatStorage", () => {
  it("uses MB until 1 GB, then GB", () => {
    expect(formatStorage(0)).toBe("0 MB");
    expect(formatStorage(200 * 1024)).toBe("Under 1 MB");
    expect(formatStorage(12.34 * MB)).toBe("12.3 MB");
    expect(formatStorage(312 * MB)).toBe("312 MB");
    expect(formatStorage(1024 * MB)).toBe("1 GB");
    expect(formatStorage(1.5 * 1024 * MB)).toBe("1.5 GB");
  });
});

describe("storageView", () => {
  const LIMIT = 1024 * MB;
  it("is calm below 80 percent and says nothing", () => {
    const v = storageView(312 * MB, LIMIT);
    expect(v.tone).toBe("ok");
    expect(v.message).toBeNull();
    expect(v.left).toBe("712 MB");
    expect(v.percent).toBeCloseTo(30.5, 1);
  });
  it("warns from 80 percent, then turns urgent from 95 and at 100", () => {
    expect(storageView(0.8 * LIMIT, LIMIT).tone).toBe("warn");
    expect(storageView(0.8 * LIMIT, LIMIT).message).toMatch(/getting full/);
    expect(storageView(0.96 * LIMIT, LIMIT).tone).toBe("danger");
    expect(storageView(0.96 * LIMIT, LIMIT).message).toMatch(/almost full/);
    expect(storageView(LIMIT, LIMIT).message).toMatch(/is full/);
  });
  it("caps at 100 percent and never shows negative space left", () => {
    const v = storageView(2 * LIMIT, LIMIT);
    expect(v.percent).toBe(100);
    expect(v.left).toBe("0 MB");
  });
  it("copes with an empty store and a zero limit", () => {
    expect(storageView(0, LIMIT).percent).toBe(0);
    expect(() => storageView(5, 0)).not.toThrow();
  });
});

describe("backupView", () => {
  const base = { sheetId: "abc", frequency: "daily", lastOk: true, lastStatus: "Copied 6 tables", lastSyncedAt: ago(3 * HOUR) };

  it("is calm after a recent good copy", () => {
    const v = backupView(base, NOW);
    expect(v.tone).toBe("ok");
    expect(v.headline).toBe("Last backup 3 hours ago");
    expect(v.action).toBeNull();
    expect(v.urgent).toBe(false);
  });
  it("is loud and urgent when the last copy failed, and says why and when the last good copy was", () => {
    const v = backupView({ ...base, lastOk: false, lastStatus: "Sheet not shared.", lastSyncedAt: ago(2 * DAY) }, NOW);
    expect(v.tone).toBe("danger");
    expect(v.urgent).toBe(true);
    expect(v.detail).toContain("Sheet not shared.");
    expect(v.detail).toContain("2 days ago");
    expect(v.action?.label).toBe("Try again");
  });
  it("says there is no good copy when it failed before ever working", () => {
    const v = backupView({ ...base, lastOk: false, lastStatus: null, lastSyncedAt: null }, NOW);
    expect(v.detail).toContain("no good copy yet");
  });
  it("tells the owner to set one up when no sheet is saved", () => {
    const v = backupView({ ...base, sheetId: null, lastOk: null, lastSyncedAt: null, frequency: "off" }, NOW);
    expect(v.tone).toBe("neutral");
    expect(v.action?.label).toBe("Set up backup");
  });
  it("waits for the first copy when a sheet is saved but nothing ran", () => {
    expect(backupView({ ...base, lastOk: null, lastSyncedAt: null }, NOW).headline).toBe("Waiting for the first backup");
  });
  it("calls a daily backup late after two days and an hourly one after two hours", () => {
    expect(backupView({ ...base, lastSyncedAt: ago(47 * HOUR) }, NOW).tone).toBe("ok");
    expect(backupView({ ...base, lastSyncedAt: ago(49 * HOUR) }, NOW).headline).toBe("The backup is late");
    expect(backupView({ ...base, frequency: "hourly", lastSyncedAt: ago(3 * HOUR) }, NOW).tone).toBe("warn");
  });
  it("never calls a backup late when automatic copying is off", () => {
    const v = backupView({ ...base, frequency: "off", lastSyncedAt: ago(20 * DAY) }, NOW);
    expect(v.tone).toBe("neutral");
    expect(v.detail).toContain("Automatic copying is off");
  });
  it("treats an unknown frequency as off instead of crashing", () => {
    expect(() => backupView({ ...base, frequency: "monthly" }, NOW)).not.toThrow();
  });
});

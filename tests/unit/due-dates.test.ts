import { describe, expect, it } from "vitest";
import { balanceMeta } from "@/lib/dashboard-mappers";
import { dueState, dueText } from "@/lib/due-dates";

describe("dueState", () => {
  it("has nothing to say without a date or with nothing left to pay", () => {
    expect(dueState(null, 5000, "2026-12-12")).toEqual({ kind: "none" });
    expect(dueState("2026-12-20", 0, "2026-12-12")).toEqual({ kind: "none" });
  });
  it("counts days to a future date, today, and days late", () => {
    expect(dueState("2026-12-20", 100, "2026-12-12")).toEqual({ kind: "upcoming", days: 8 });
    expect(dueState("2026-12-12", 100, "2026-12-12")).toEqual({ kind: "today" });
    expect(dueState("2026-12-09", 100, "2026-12-12")).toEqual({ kind: "overdue", days: 3 });
  });
  it("counts across a month and a year end", () => {
    expect(dueState("2027-01-02", 100, "2026-12-30")).toEqual({ kind: "upcoming", days: 3 });
    expect(dueState("2026-12-30", 100, "2027-01-02")).toEqual({ kind: "overdue", days: 3 });
  });
  it("reads a bad date as no date", () => {
    expect(dueState("soon", 100, "2026-12-12")).toEqual({ kind: "none" });
  });
});

describe("dueText", () => {
  it("words each state", () => {
    expect(dueText("2026-12-20", { kind: "upcoming", days: 8 })).toBe("Pay by 20 Dec 2026");
    expect(dueText("2026-12-12", { kind: "today" })).toBe("Pay today");
    expect(dueText("2026-12-09", { kind: "overdue", days: 3 })).toBe("Overdue since 09 Dec 2026");
    expect(dueText(null, { kind: "none" })).toBe("");
  });
});

describe("balanceMeta", () => {
  it("adds the overdue part only when some of it is late", () => {
    expect(balanceMeta(4500, 0, null)).toMatch(/due$/);
    expect(balanceMeta(4500, 3000, "2026-12-09")).toMatch(/due, .*3,000.* overdue since 09 Dec 2026$/);
  });
});

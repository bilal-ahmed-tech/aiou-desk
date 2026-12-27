import { describe, expect, it } from "vitest";
import { daysBetween, upcomingDeadlines } from "@/lib/deadlines";

describe("session deadlines", () => {
  it("counts whole days", () => {
    expect(daysBetween("2026-12-27", "2027-01-05")).toBe(9);
    expect(daysBetween("2026-12-27", "2026-12-27")).toBe(0);
    expect(daysBetween("2026-12-27", "2026-12-20")).toBe(-7);
  });

  it("lists only dates that are close, nearest first", () => {
    const rows = [
      { session_code: "2027-spring", admissions_close_on: "2027-01-05", fees_close_on: "2027-03-01" },
      { session_code: "2026-autumn", admissions_close_on: "2026-12-01", fees_close_on: "2026-12-27" },
    ];
    const list = upcomingDeadlines(rows, "2026-12-27");
    expect(list.map((n) => n.daysLeft)).toEqual([0, 9]);
    expect(list[0]?.text).toBe("Fee payment for Autumn 2026 closes today");
    expect(list[1]?.text).toBe("Admissions for Spring 2027 close in 9 days");
  });

  it("says tomorrow for one day left", () => {
    const [n] = upcomingDeadlines([{ session_code: "2027-spring", admissions_close_on: "2026-12-28", fees_close_on: null }], "2026-12-27");
    expect(n?.text).toContain("closes tomorrow");
  });
});

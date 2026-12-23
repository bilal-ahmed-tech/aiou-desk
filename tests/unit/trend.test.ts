import { describe, expect, it } from "vitest";
import { trendForYear } from "@/lib/trend";

describe("trendForYear", () => {
  it("always gives twelve months, zero where nothing happened", () => {
    const t = trendForYear(2026, [{ monthStart: "2026-03-01", collected: 5000, commissionEarned: 800 }]);
    expect(t).toHaveLength(12);
    expect(t[0]).toEqual({ key: "2026-01", collected: 0, commission: 0 });
    expect(t[2]).toEqual({ key: "2026-03", collected: 5000, commission: 800 });
  });
  it("ignores other years and treats unknown commission as zero", () => {
    const t = trendForYear(2026, [
      { monthStart: "2025-03-01", collected: 9, commissionEarned: 9 },
      { monthStart: "2026-04-01", collected: 100, commissionEarned: null },
    ]);
    expect(t[2]?.collected).toBe(0);
    expect(t[3]).toEqual({ key: "2026-04", collected: 100, commission: 0 });
  });
});

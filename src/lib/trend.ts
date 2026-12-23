export interface TrendMonth {
  /** "2026-03" */
  key: string;
  collected: number;
  commission: number;
}

/** The twelve months of one year for the dashboard chart, with zero where nothing happened. */
export function trendForYear(
  year: number,
  months: { monthStart: string; collected: number; commissionEarned: number | null }[],
): TrendMonth[] {
  const byMonth = new Map(months.map((m) => [m.monthStart.slice(0, 7), m]));
  return Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, "0")}`;
    const row = byMonth.get(key);
    return { key, collected: row?.collected ?? 0, commission: row?.commissionEarned ?? 0 };
  });
}

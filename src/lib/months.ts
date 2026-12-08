import { todayInPakistan } from "@/lib/format";

/** A month is written "2026-12". */
const MONTH_PATTERN = /^(20\d{2})-(0[1-9]|1[0-2])$/;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The current month in Pakistan, as "2026-12". */
export function currentMonthKey(now: Date): string {
  return todayInPakistan(now).slice(0, 7);
}

/** Uses the typed month when it is valid, otherwise the fallback. */
export function parseMonthKey(value: string | null | undefined, fallback: string): string {
  return value !== undefined && value !== null && MONTH_PATTERN.test(value) ? value : fallback;
}

/** The month `delta` months after (or before) the given one. */
export function shiftMonth(key: string, delta: number): string {
  const match = MONTH_PATTERN.exec(key);
  if (!match) throw new Error(`Not a month: ${key}`);
  const total = Number(match[1]) * 12 + (Number(match[2]) - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** The first day of the month, as the database expects it: "2026-12-01". */
export function monthStart(key: string): string {
  return `${key}-01`;
}

/** "2026-12" becomes "December 2026". */
export function formatMonth(key: string): string {
  const match = MONTH_PATTERN.exec(key);
  if (!match) return key;
  return `${MONTH_NAMES[Number(match[2]) - 1] ?? ""} ${match[1]}`;
}

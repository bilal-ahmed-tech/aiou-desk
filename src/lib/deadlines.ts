import { formatSession } from "@/lib/sessions";

export interface DeadlineRow {
  session_code: string;
  admissions_close_on: string | null;
  fees_close_on: string | null;
}

export interface DeadlineNotice {
  key: string;
  text: string;
  /** Days left; 0 means today. */
  daysLeft: number;
}

/** Whole days from one calendar day to another (both as yyyy-mm-dd). Negative when the second is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** The last dates that are today or coming within `within` days, nearest first. */
export function upcomingDeadlines(rows: readonly DeadlineRow[], today: string, within = 30): DeadlineNotice[] {
  const notices: DeadlineNotice[] = [];
  for (const row of rows) {
    const name = formatSession(row.session_code);
    for (const [kind, date] of [
      ["Admissions", row.admissions_close_on],
      ["Fee payment", row.fees_close_on],
    ] as const) {
      if (date === null) continue;
      const daysLeft = daysBetween(today, date);
      if (daysLeft < 0 || daysLeft > within) continue;
      notices.push({
        key: `${row.session_code}-${kind}`,
        text: `${kind} for ${name} ${daysLeft === 0 ? "closes today" : daysLeft === 1 ? "closes tomorrow" : `close in ${daysLeft} days`}`,
        daysLeft,
      });
    }
  }
  return notices.sort((a, b) => a.daysLeft - b.daysLeft);
}

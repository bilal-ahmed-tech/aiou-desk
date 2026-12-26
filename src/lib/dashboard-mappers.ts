import { formatDate, formatRupees } from "@/lib/format";
import { formatSession } from "@/lib/sessions";

/** One line in a "needs attention" list. */
export interface AttentionItem {
  id: string;
  name: string;
  detail: string;
  meta: string;
  /** Where the person goes to act on this line, when there is one. */
  href?: string | undefined;
  /** A phone number to call or message, when the line is about money owed. */
  phone?: string | undefined;
}

export type AttentionKey =
  "objections" | "unchecked" | "no_news" | "balances" | "next_year" | "advance" | "aiou_fees" | "followups";

export const ATTENTION_TEXT: Record<AttentionKey, { title: string; empty: string }> = {
  objections: { title: "Objections not resolved", empty: "No objections outstanding." },
  unchecked: { title: "Confirmed, waiting for a check", empty: "Nothing waiting for a check." },
  no_news: { title: "No news from AIOU", empty: "Every application has had news." },
  balances: { title: "Balances due now", empty: "No balances due right now." },
  next_year: { title: "Next year's fee not entered", empty: "No next-year fees are pending." },
  advance: { title: "Advance admissions opening soon", empty: "No advance admissions are close." },
  aiou_fees: { title: "AIOU fees to confirm", empty: "All AIOU fees are confirmed." },
  followups: { title: "Follow-ups due", empty: "No follow-ups are due." },
};

/** The month summary as the database returns it. Commission and net are null for an assistant. */
export interface SummaryRow {
  month_start: string;
  commission_earned: number | null;
  commission_unknown: number | null;
  collected: number | null;
  other_income: number | null;
  expenses: number | null;
  net: number | null;
  still_to_collect: number | null;
}

export interface MonthSummary {
  monthStart: string;
  commissionEarned: number | null;
  commissionUnknown: number;
  collected: number;
  otherIncome: number;
  expenses: number;
  net: number | null;
  stillToCollect: number;
}

export function mapSummary(row: SummaryRow): MonthSummary {
  return {
    monthStart: row.month_start,
    commissionEarned: row.commission_earned === null ? null : Number(row.commission_earned),
    commissionUnknown: Number(row.commission_unknown ?? 0),
    collected: Number(row.collected ?? 0),
    otherIncome: Number(row.other_income ?? 0),
    expenses: Number(row.expenses ?? 0),
    net: row.net === null ? null : Number(row.net),
    stillToCollect: Number(row.still_to_collect ?? 0),
  };
}

/**
 * Adds up every month for the overall report. "Still to collect" is a balance as of today,
 * not a monthly figure, so it is taken once and not added up.
 */
export function sumMonths(months: readonly MonthSummary[]): MonthSummary {
  const hasCommission = months.some((month) => month.commissionEarned !== null);
  return {
    monthStart: "",
    commissionEarned: hasCommission
      ? months.reduce((sum, month) => sum + (month.commissionEarned ?? 0), 0)
      : null,
    commissionUnknown: months.reduce((sum, month) => sum + month.commissionUnknown, 0),
    collected: months.reduce((sum, month) => sum + month.collected, 0),
    otherIncome: months.reduce((sum, month) => sum + month.otherIncome, 0),
    expenses: months.reduce((sum, month) => sum + month.expenses, 0),
    net: months.some((month) => month.net !== null)
      ? months.reduce((sum, month) => sum + (month.net ?? 0), 0)
      : null,
    stillToCollect: months[0]?.stillToCollect ?? 0,
  };
}

/** "1 day", "3 days". */
export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function text(value: string | null | undefined): string {
  return value ?? "";
}

function admissionHref(id: string | null): string | undefined {
  return id === null ? undefined : `/admissions/${id}`;
}

function key(id: string | null | undefined, index: number): string {
  return id ?? `row-${index}`;
}

export interface ObjectionRow {
  objection_id: string | null;
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  note: string | null;
  days_open: number | null;
}

export function mapObjections(rows: readonly ObjectionRow[]): AttentionItem[] {
  return rows.map((row, index) => ({
    id: key(row.objection_id, index),
    href: admissionHref(row.admission_id),
    name: text(row.student_name),
    detail: [text(row.programme_name), text(row.note)].filter(Boolean).join(": "),
    meta: `${plural(Number(row.days_open ?? 0), "day")} open`,
  }));
}

export interface UncheckedRow {
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  confirmed_on: string | null;
}

export function mapUnchecked(rows: readonly UncheckedRow[]): AttentionItem[] {
  return rows.map((row, index) => ({
    id: key(row.admission_id, index),
    href: admissionHref(row.admission_id),
    name: text(row.student_name),
    detail: text(row.programme_name),
    meta: row.confirmed_on ? `Confirmed ${formatDate(row.confirmed_on)}` : "Confirmed",
  }));
}

export interface NoNewsRow {
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  days_waiting: number | null;
  waiting_since: string | null;
}

export function mapNoNews(rows: readonly NoNewsRow[]): AttentionItem[] {
  return rows.map((row, index) => ({
    id: key(row.admission_id, index),
    href: admissionHref(row.admission_id),
    name: text(row.student_name),
    detail: text(row.programme_name),
    meta: row.waiting_since
      ? `${plural(Number(row.days_waiting ?? 0), "day")}, since ${formatDate(row.waiting_since)}`
      : plural(Number(row.days_waiting ?? 0), "day"),
  }));
}

export interface BalanceRow {
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  due_now: number | null;
  phone: string | null;
  overdue_amount?: number | null;
  overdue_since?: string | null;
}

/** "Rs 4,500 due", or when part of it is late, "Rs 4,500 due, Rs 3,000 overdue since 10 Dec 2026". */
export function balanceMeta(dueNow: number, overdue: number, overdueSince: string | null): string {
  const due = `${formatRupees(dueNow)} due`;
  if (overdue <= 0 || overdueSince === null) return due;
  return `${due}, ${formatRupees(overdue)} overdue since ${formatDate(overdueSince)}`;
}

export interface FollowUpRow {
  follow_up_id: string | null;
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  note: string | null;
  due_on: string | null;
  days_late: number | null;
  phone: string | null;
}

export function mapFollowUps(rows: readonly FollowUpRow[]): AttentionItem[] {
  return rows.map((row, index) => ({
    id: key(row.follow_up_id, index),
    href: admissionHref(row.admission_id),
    name: text(row.student_name),
    detail: text(row.note),
    meta: Number(row.days_late ?? 0) > 0 ? `${plural(Number(row.days_late), "day")} late` : "Due today",
    phone: row.phone ?? undefined,
  }));
}

export function mapBalances(rows: readonly BalanceRow[]): AttentionItem[] {
  return rows.map((row, index) => ({
    id: key(row.admission_id, index),
    href: admissionHref(row.admission_id),
    name: text(row.student_name),
    detail: text(row.programme_name),
    meta: balanceMeta(Number(row.due_now ?? 0), Number(row.overdue_amount ?? 0), row.overdue_since ?? null),
    phone: row.phone ?? undefined,
  }));
}

export interface NextYearRow {
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  next_session: string | null;
  sessions_away: number | null;
}

export function mapNextYear(rows: readonly NextYearRow[]): AttentionItem[] {
  return rows.map((row, index) => {
    const away = Number(row.sessions_away ?? 0);
    const when = row.next_session ? formatSession(row.next_session) : "";
    const state = away < 0 ? "overdue" : away === 0 ? "this session" : "next session";
    return {
      id: key(row.admission_id, index),
      name: text(row.student_name),
      detail: text(row.programme_name),
      meta: when === "" ? state : `${when}, ${state}`,
      href: `/admissions/${key(row.admission_id, index)}/next-year`,
    };
  });
}

export interface AdvanceRow {
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  start_session: string | null;
}

export function mapAdvance(rows: readonly AdvanceRow[]): AttentionItem[] {
  return rows.map((row, index) => ({
    id: key(row.admission_id, index),
    href: admissionHref(row.admission_id),
    name: text(row.student_name),
    detail: text(row.programme_name),
    meta: row.start_session ? `Starts ${formatSession(row.start_session)}` : "",
  }));
}

export interface AiouFeeRow {
  admission_id: string | null;
  student_name: string | null;
  programme_name: string | null;
  aiou_fee_missing: number | null;
  aiou_fee_unconfirmed: number | null;
}

export function mapAiouFees(rows: readonly AiouFeeRow[]): AttentionItem[] {
  return rows.map((row, index) => {
    const missing = Number(row.aiou_fee_missing ?? 0);
    const unconfirmed = Number(row.aiou_fee_unconfirmed ?? 0);
    const parts: string[] = [];
    if (missing > 0) parts.push(`${plural(missing, "fee")} missing`);
    if (unconfirmed > 0) parts.push(`${plural(unconfirmed, "fee")} copied, not confirmed`);
    return {
      id: key(row.admission_id, index),
      href: admissionHref(row.admission_id),
      name: text(row.student_name),
      detail: text(row.programme_name),
      meta: parts.join(", "),
    };
  });
}

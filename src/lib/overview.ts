import type { AdmissionStatus } from "@/data/labels";
import { friendlyError } from "@/lib/errors";
import { monthStart, shiftMonth } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";

/** How many admissions the "added this month" table shows. */
const MONTH_ROWS = 10;

const STATUSES: readonly AdmissionStatus[] = [
  "advance",
  "in_process",
  "objection",
  "confirmed",
  "cancelled",
];

export type StatusCounts = Record<AdmissionStatus, number>;

export interface MonthAdmission {
  id: string;
  studentName: string;
  programmeName: string;
  startSession: string;
  status: AdmissionStatus;
  totalDue: number;
  paid: number;
  balance: number;
}

export interface Overview {
  /** Every student ever added. */
  students: number;
  /** Every admission, by status. Not limited to the month. */
  statusCounts: StatusCounts;
  /** How many admissions were added in the chosen month, or ever when no month is chosen. */
  monthTotal: number;
  /** The newest of them. */
  monthRows: MonthAdmission[];
}

export type OverviewResult = { ok: true; data: Overview } | { ok: false; error: string };

/** The moment a month starts in Pakistan. Pakistan is UTC+5 all year. */
function pakistanMonthStart(monthKey: string): string {
  return `${monthStart(monthKey)}T00:00:00+05:00`;
}

/** The overall counts, and the admissions added in the chosen month. */
export async function loadOverview(monthKey: string | null): Promise<OverviewResult> {
  const supabase = await createClient();

  let latest = supabase
    .from("admission_list")
    .select(
      "admission_id, student_name, programme_name, start_session, status, total_due, paid_total, balance_due",
      { count: "exact" },
    );
  // With no month chosen this is the newest admissions of all time.
  if (monthKey !== null) {
    latest = latest
      .gte("created_at", pakistanMonthStart(monthKey))
      .lt("created_at", pakistanMonthStart(shiftMonth(monthKey, 1)));
  }

  const [students, month, ...byStatus] = await Promise.all([
    supabase.from("students").select("*", { count: "exact", head: true }),
    latest.order("created_at", { ascending: false }).limit(MONTH_ROWS),
    ...STATUSES.map((status) =>
      supabase.from("admissions").select("*", { count: "exact", head: true }).eq("status", status),
    ),
  ]);

  const failure = [students, month, ...byStatus].find((result) => result.error !== null);
  if (failure?.error) {
    return { ok: false, error: friendlyError(failure.error).message };
  }

  const statusCounts = { advance: 0, in_process: 0, objection: 0, confirmed: 0, cancelled: 0 };
  STATUSES.forEach((status, index) => {
    statusCounts[status] = byStatus[index]?.count ?? 0;
  });

  const monthRows: MonthAdmission[] = (month.data ?? []).map((row, index) => ({
    id: row.admission_id ?? `row-${index}`,
    studentName: row.student_name ?? "",
    programmeName: row.programme_name ?? "",
    startSession: row.start_session ?? "",
    status: row.status ?? "in_process",
    totalDue: Number(row.total_due ?? 0),
    paid: Number(row.paid_total ?? 0),
    balance: Number(row.balance_due ?? 0),
  }));

  return {
    ok: true,
    data: {
      students: students.count ?? 0,
      statusCounts,
      monthTotal: month.count ?? monthRows.length,
      monthRows,
    },
  };
}

import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export interface ReportMonth {
  month: string;
  commission: number;
  collected: number;
  otherIncome: number;
  expenses: number;
  net: number;
}

export interface CommissionLine {
  admissionId: string;
  /** The first day this commission is counted, which is the month it shows up in. */
  countedOn: string;
  studentName: string;
  programme: string;
  studentFees: number;
  aiouFees: number;
  commission: number | null;
}

export interface YearReport {
  year: number;
  months: ReportMonth[];
  commissionLines: CommissionLine[];
  totals: { commission: number; collected: number; otherIncome: number; expenses: number; net: number };
}

export type YearReportResult = { ok: true; data: YearReport } | { ok: false; error: string };

/** One calendar year: every month, and each batch of fees that earned commission in it. Owner use only. */
export async function loadYearReport(year: number): Promise<YearReportResult> {
  const supabase = await createClient();
  const from = `${year}-01-01`;
  const to = `${year + 1}-01-01`;

  const [months, byMonth] = await Promise.all([
    supabase.rpc("dashboard_by_month"),
    supabase
      .from("admission_commission_by_month")
      .select("admission_id, counted_on, student_total, aiou_total, commission")
      .gte("month", from)
      .lt("month", to)
      .order("counted_on", { ascending: true }),
  ]);
  const failure = [months, byMonth].find((r) => r.error !== null);
  if (failure?.error) return { ok: false, error: friendlyError(failure.error).message };

  const ids = [...new Set((byMonth.data ?? []).map((row) => row.admission_id).filter((id): id is string => id !== null))];
  const admissions = ids.length
    ? await supabase.from("admissions").select("id, programme_name, students(full_name)").in("id", ids)
    : { data: [], error: null };
  if (admissions.error) return { ok: false, error: friendlyError(admissions.error).message };
  const byId = new Map(admissions.data.map((a) => [a.id, a]));

  const rows: ReportMonth[] = (months.data ?? [])
    .filter((m) => m.month_start >= from && m.month_start < to)
    .map((m) => ({
      month: m.month_start,
      commission: Number(m.commission_earned),
      collected: Number(m.collected),
      otherIncome: Number(m.other_income),
      expenses: Number(m.expenses),
      net: Number(m.net),
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const lines: CommissionLine[] = (byMonth.data ?? []).flatMap((row) => {
    const admission = row.admission_id === null ? undefined : byId.get(row.admission_id);
    if (admission === undefined || row.admission_id === null) return [];
    return [
      {
        admissionId: row.admission_id,
        countedOn: row.counted_on ?? "",
        studentName: admission.students.full_name,
        programme: admission.programme_name,
        studentFees: Number(row.student_total ?? 0),
        aiouFees: Number(row.aiou_total ?? 0),
        commission: row.commission === null ? null : Number(row.commission),
      },
    ];
  });

  const sum = (pick: (r: ReportMonth) => number) => rows.reduce((t, r) => t + pick(r), 0);
  return {
    ok: true,
    data: {
      year,
      months: rows,
      commissionLines: lines,
      totals: {
        commission: sum((r) => r.commission),
        collected: sum((r) => r.collected),
        otherIncome: sum((r) => r.otherIncome),
        expenses: sum((r) => r.expenses),
        net: sum((r) => r.net),
      },
    },
  };
}

/** The name the downloaded PDF is saved under. */
export function pdfFileName(year: number): string {
  return `aiou-report-${year}.pdf`;
}

/** The footer line on the PDF: who issued it. Falls back to the business name. */
export function issuedByLine(settings: {
  businessName?: string | null;
  teacherName?: string | null;
  teacherPhone?: string | null;
}): string {
  const name = settings.teacherName?.trim() || settings.businessName?.trim() || "AIOU Desk";
  const phone = settings.teacherPhone?.trim();
  return `Issued by ${name}${phone ? `, ${phone}` : ""}`;
}

/** A spreadsheet cell that cannot be run as a formula when opened in Excel. */
export function csvCell(value: string | number | null): string {
  if (value === null) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(report: YearReport): string {
  const lines: string[] = [];
  lines.push(["Month", "Commission", "Collected", "Other income", "Expenses", "Net"].join(","));
  for (const m of report.months) {
    lines.push([m.month.slice(0, 7), m.commission, m.collected, m.otherIncome, m.expenses, m.net].map(csvCell).join(","));
  }
  const t = report.totals;
  lines.push(["Total", t.commission, t.collected, t.otherIncome, t.expenses, t.net].map(csvCell).join(","));
  lines.push("");
  lines.push(["Counted on", "Student", "Programme", "Student fees", "AIOU fees", "Commission"].join(","));
  for (const c of report.commissionLines) {
    lines.push([c.countedOn, c.studentName, c.programme, c.studentFees, c.aiouFees, c.commission].map(csvCell).join(","));
  }
  return lines.join("\r\n");
}

export interface CollectionRow {
  kind: "assistant" | "programme";
  label: string;
  payments: number;
  collected: number;
}

/**
 * Money collected in a year by team member and by programme. An empty list when there is nothing or
 * when it cannot be loaded: the rest of the report does not depend on it.
 */
export async function loadCollections(year: number): Promise<CollectionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_collections", { p_year: year });
  if (error) return [];
  return data.flatMap((row) =>
    row.kind === "assistant" || row.kind === "programme"
      ? [{ kind: row.kind, label: row.label, payments: row.payments, collected: Number(row.collected) }]
      : [],
  );
}

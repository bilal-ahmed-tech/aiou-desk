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
  confirmedOn: string;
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

/** One calendar year: every month, and each confirmed admission that earned commission. Owner use only. */
export async function loadYearReport(year: number): Promise<YearReportResult> {
  const supabase = await createClient();
  const from = `${year}-01-01`;
  const to = `${year + 1}-01-01`;

  const [months, admissions] = await Promise.all([
    supabase.rpc("dashboard_by_month"),
    supabase
      .from("admissions")
      .select("id, confirmed_on, programme_name, students(full_name)")
      .eq("status", "confirmed")
      .gte("confirmed_on", from)
      .lt("confirmed_on", to)
      .order("confirmed_on", { ascending: true }),
  ]);
  const failure = [months, admissions].find((r) => r.error !== null);
  if (failure?.error) return { ok: false, error: friendlyError(failure.error).message };

  const ids = admissions.data?.map((a) => a.id) ?? [];
  const money = ids.length
    ? await supabase.from("admission_money").select("admission_id, total_due, aiou_total, commission").in("admission_id", ids)
    : { data: [], error: null };
  if (money.error) return { ok: false, error: friendlyError(money.error).message };
  const byId = new Map(money.data.map((m) => [m.admission_id, m]));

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

  const lines: CommissionLine[] = (admissions.data ?? []).map((a) => {
    const m = byId.get(a.id);
    return {
      admissionId: a.id,
      confirmedOn: a.confirmed_on ?? "",
      studentName: a.students.full_name,
      programme: a.programme_name,
      studentFees: Number(m?.total_due ?? 0),
      aiouFees: Number(m?.aiou_total ?? 0),
      commission: m?.commission === null || m?.commission === undefined ? null : Number(m.commission),
    };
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
  lines.push(["Confirmed on", "Student", "Programme", "Student fees", "AIOU fees", "Commission"].join(","));
  for (const c of report.commissionLines) {
    lines.push([c.confirmedOn, c.studentName, c.programme, c.studentFees, c.aiouFees, c.commission].map(csvCell).join(","));
  }
  return lines.join("\r\n");
}

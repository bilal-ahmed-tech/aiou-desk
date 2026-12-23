import { ADMISSION_STATUSES, type AdmissionStatus } from "@/data/labels";
import { friendlyError } from "@/lib/errors";
import { cleanSearch } from "@/lib/students";
import { createClient } from "@/lib/supabase/server";

export const ADMISSIONS_PER_PAGE = 20;

/** Status choices for the list. The first, "all", leaves the address clean. */
export const ADMISSION_STATUS_FILTERS = [
  { value: "open", label: "Open" },
  { value: "all", label: "All" },
  ...ADMISSION_STATUSES.map((s) => ({ value: s.value, label: s.label })),
] as const;

export const MONEY_FILTERS = [
  { value: "any", label: "Any" },
  { value: "owes", label: "Owes money" },
  { value: "paid", label: "Paid in full" },
  { value: "credit", label: "Has credit" },
] as const;

export const CHECK_FILTERS = [
  { value: "any", label: "Any" },
  { value: "check", label: "Needs a check" },
] as const;

/**
 * The dashboard's own lists, so "See all" opens exactly the admissions that were counted.
 * "AIOU fees" is only ever filled for someone who may see commission.
 */
export const LIST_FILTERS = [
  { value: "any", label: "Any" },
  { value: "next_year", label: "Next year's fee" },
  { value: "no_news", label: "No news from AIOU" },
  { value: "aiou_fees", label: "AIOU fee to confirm" },
] as const;

export type ListFilter = (typeof LIST_FILTERS)[number]["value"];

export function listFilter(value: string | undefined): ListFilter {
  return LIST_FILTERS.find((f) => f.value === value)?.value ?? "any";
}

export type CheckFilter = (typeof CHECK_FILTERS)[number]["value"];

export function checkFilter(value: string | undefined): CheckFilter {
  return CHECK_FILTERS.find((f) => f.value === value)?.value ?? "any";
}

export type MoneyFilter = (typeof MONEY_FILTERS)[number]["value"];
/** "open" means every status except cancelled, which is the everyday work list. */
export type StatusFilter = "open" | "all" | AdmissionStatus;

export function statusFilter(value: string | undefined): StatusFilter {
  return ADMISSION_STATUS_FILTERS.find((f) => f.value === value)?.value ?? "open";
}

export function moneyFilter(value: string | undefined): MoneyFilter {
  return MONEY_FILTERS.find((f) => f.value === value)?.value ?? "any";
}

export interface AdmissionListRow {
  admissionId: string;
  studentId: string;
  studentName: string;
  fatherName: string;
  programmeName: string;
  startSession: string;
  status: AdmissionStatus;
  needsCheck: boolean;
  totalDue: number;
  paidTotal: number;
  balanceDue: number;
  credit: number;
}

export type AdmissionsResult =
  | { ok: true; rows: AdmissionListRow[]; total: number }
  | { ok: false; error: string };

/** Every admission, newest first, narrowed by what was typed and the filters picked. */
export async function searchAdmissions(
  query: string,
  status: StatusFilter,
  money: MoneyFilter,
  check: CheckFilter,
  list: ListFilter,
  page: number,
): Promise<AdmissionsResult> {
  const supabase = await createClient();
  const q = cleanSearch(query);
  const from = (page - 1) * ADMISSIONS_PER_PAGE;

  let request = supabase
    .from("admission_list")
    .select(
      "admission_id, student_id, student_name, father_name, programme_name, start_session, status, needs_check, total_due, paid_total, balance_due, credit, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + ADMISSIONS_PER_PAGE - 1);

  if (status === "open") request = request.neq("status", "cancelled");
  else if (status !== "all") request = request.eq("status", status);

  if (money === "owes") request = request.gt("balance_due", 0);
  else if (money === "paid") request = request.lte("balance_due", 0).gt("total_due", 0);
  else if (money === "credit") request = request.gt("credit", 0);

  // Same rule as the dashboard list: flagged, and not yet checked by the owner.
  if (check === "check") request = request.eq("needs_check", true).is("checked_at", null);

  if (list === "next_year") request = request.eq("next_year_due", true);
  else if (list === "no_news") request = request.eq("no_news", true);
  else if (list === "aiou_fees") request = request.eq("aiou_unconfirmed", true);

  if (q !== "") {
    const digits = q.replace(/\D/g, "");
    request =
      digits.length >= 3 && digits.length === q.replace(/[ -]/g, "").length
        ? request.or(`cnic.ilike.%${digits}%,phone.ilike.%${digits}%`)
        : request.or(
            `student_name.ilike.%${q}%,father_name.ilike.%${q}%,programme_name.ilike.%${q}%`,
          );
  }

  const { data, count, error } = await request;
  if (error) return { ok: false, error: friendlyError(error).message };

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.flatMap((row) =>
      row.admission_id === null || row.student_id === null || row.status === null
        ? []
        : [
            {
              admissionId: row.admission_id,
              studentId: row.student_id,
              studentName: row.student_name ?? "",
              fatherName: row.father_name ?? "",
              programmeName: row.programme_name ?? "",
              startSession: row.start_session ?? "",
              status: row.status,
              needsCheck: row.needs_check ?? false,
              totalDue: Number(row.total_due ?? 0),
              paidTotal: Number(row.paid_total ?? 0),
              balanceDue: Number(row.balance_due ?? 0),
              credit: Number(row.credit ?? 0),
            },
          ],
    ),
  };
}

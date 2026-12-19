import { friendlyError } from "@/lib/errors";
import { cleanSearch } from "@/lib/students";
import { createClient } from "@/lib/supabase/server";

export const PAYMENTS_PER_PAGE = 20;

/** Which payments the list shows. "posted" is the everyday view; "all" includes voided ones. */
export const PAYMENT_FILTERS = ["posted", "voided", "all"] as const;
export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];

export interface PaymentRow {
  paymentId: string;
  admissionId: string;
  receiptNo: string;
  paidOn: string;
  method: string;
  amount: number;
  status: "posted" | "voided";
  hasProof: boolean;
  balanceAfter: number | null;
  paidDirectToAiou: boolean;
  studentName: string;
  programmeName: string;
}

export type PaymentsResult =
  | { ok: true; rows: PaymentRow[]; total: number }
  | { ok: false; error: string };

/** Anything that is not one of the three choices means "posted". */
export function paymentFilter(value: string | undefined): PaymentFilter {
  return PAYMENT_FILTERS.find((f) => f === value) ?? "posted";
}

/** PostgREST returns a to-one embed as an object; be sure of it either way. */
function one<T>(value: T | T[] | null | undefined): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * Every payment across all admissions, newest first. Read-only: recording and
 * voiding stay on the admission page. Staff (owner and assistant) may read it;
 * the database checks the role through the security-invoker views.
 */
export async function searchPayments(
  query: string,
  page: number,
  filter: PaymentFilter,
): Promise<PaymentsResult> {
  const supabase = await createClient();
  const q = cleanSearch(query);
  const from = (page - 1) * PAYMENTS_PER_PAGE;

  let request = supabase
    .from("payment_ledger")
    .select(
      "payment_id, admission_id, receipt_no, paid_on, method, amount, status, has_proof, balance_after, paid_direct_to_aiou, note, admissions!inner(programme_name, students(full_name))",
      { count: "exact" },
    )
    .order("paid_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + PAYMENTS_PER_PAGE - 1);

  if (filter !== "all") request = request.eq("status", filter);

  if (q !== "") {
    request = request.or(
      `receipt_no.ilike.%${q}%,note.ilike.%${q}%,admissions.students.full_name.ilike.%${q}%,admissions.programme_name.ilike.%${q}%`,
    );
  }

  const { data, count, error } = await request;
  if (error) return { ok: false, error: friendlyError(error).message };

  return {
    ok: true,
    total: count ?? data.length,
    rows: data.map((row) => {
      const admission = one(row.admissions);
      const student = one(admission?.students);
      return {
        paymentId: row.payment_id ?? "",
        admissionId: row.admission_id ?? "",
        receiptNo: row.receipt_no ?? "",
        paidOn: row.paid_on ?? "",
        method: row.method ?? "",
        amount: Number(row.amount ?? 0),
        status: row.status === "voided" ? "voided" : "posted",
        hasProof: row.has_proof ?? false,
        balanceAfter: row.balance_after === null ? null : Number(row.balance_after),
        paidDirectToAiou: row.paid_direct_to_aiou ?? false,
        studentName: student?.full_name ?? "",
        programmeName: admission?.programme_name ?? "",
      };
    }),
  };
}

/**
 * Every payment of the given admissions (one student's), newest first, cancelled ones included
 * so the student's history is complete. Read-only; returns an empty list if it cannot be read.
 */
export async function getPaymentsForAdmissions(admissionIds: string[]): Promise<PaymentRow[]> {
  if (admissionIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("payment_ledger")
    .select(
      "payment_id, admission_id, receipt_no, paid_on, method, amount, status, has_proof, balance_after, paid_direct_to_aiou",
    )
    .in("admission_id", admissionIds)
    .order("paid_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  return (data ?? []).map((row) => ({
    paymentId: row.payment_id ?? "",
    admissionId: row.admission_id ?? "",
    receiptNo: row.receipt_no ?? "",
    paidOn: row.paid_on ?? "",
    method: row.method ?? "",
    amount: Number(row.amount ?? 0),
    status: row.status === "voided" ? "voided" : "posted",
    hasProof: row.has_proof ?? false,
    balanceAfter: row.balance_after === null ? null : Number(row.balance_after),
    paidDirectToAiou: row.paid_direct_to_aiou ?? false,
    studentName: "",
    programmeName: "",
  }));
}

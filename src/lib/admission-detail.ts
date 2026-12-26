import type { AdmissionStatus } from "@/data/labels";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export interface AdmissionHeader {
  id: string;
  studentId: string;
  studentName: string;
  fatherName: string;
  phone: string;
  programmeCode: string;
  programmeName: string;
  submittedOn: string | null;
  deliveryMode: string;
  campusCode: string | null;
  startSession: string;
  semesterCount: number;
  /** 1 for Matric and FSc (one fee a year), otherwise 2. */
  termsPerYear: 1 | 2;
  status: AdmissionStatus;
  cancelReason: string | null;
  cancelNote: string | null;
  needsCheck: boolean;
  checkedAt: string | null;
  confirmedOn: string | null;
  aiouStudentId: string | null;
  notes: string | null;
  discountType: string | null;
  discountValue: number;
}

export interface FeeLine {
  id: string;
  kind: "semester" | "extra";
  description: string;
  sessionCode: string | null;
  studentFee: number;
  discount: number;
  amountDue: number;
  paid: number;
  remaining: number;
  isDue: boolean;
  /** The date the student promised to pay the rest by, if one was set. */
  dueDate: string | null;
}

export interface PaymentLine {
  id: string;
  receiptNo: string;
  paidOn: string;
  method: string;
  amount: number;
  status: "posted" | "voided";
  voidReason: string | null;
  note: string | null;
  paidDirectToAiou: boolean;
  hasProof: boolean;
}

export interface ObjectionLine {
  id: string;
  objectedOn: string;
  note: string;
  resolvedAt: string | null;
  /** "fixed" or "not_fixed"; null while the objection is open. */
  resolution: "fixed" | "not_fixed" | null;
  resolutionNote: string | null;
}

export interface RefundLine {
  id: string;
  returnedOn: string;
  method: string;
  amount: number;
  note: string | null;
  status: "posted" | "voided";
  voidReason: string | null;
}

export interface Money {
  totalFees: number;
  totalDiscount: number;
  totalDue: number;
  paid: number;
  balance: number;
  credit: number;
  /** Null for an assistant: the database does not send them. */
  aiouTotal: number | null;
  commission: number | null;
}

/** How much of one payment went to one fee. A payment can be split across several fees. */
export interface AllocationLine {
  paymentId: string;
  feeItemId: string;
  amount: number;
}

export interface AdmissionDetail {
  header: AdmissionHeader;
  money: Money;
  fees: FeeLine[];
  payments: PaymentLine[];
  /** Per-fee split of every payment. Voided payments are included; filter by the payment's status. */
  allocations: AllocationLine[];
  objections: ObjectionLine[];
  refunds: RefundLine[];
  /** True when every semester of the programme already has a fee. */
  allYearsEntered: boolean;
}

export type AdmissionDetailResult =
  { ok: true; data: AdmissionDetail } | { ok: false; error: string } | { ok: false; notFound: true };

/** Everything the admission page shows. The database hides AIOU money from assistants. */
export async function loadAdmissionDetail(id: string): Promise<AdmissionDetailResult> {
  const supabase = await createClient();

  const [admission, money, fees, payments, objections, refunds] = await Promise.all([
    supabase
      .from("admissions")
      .select("*, students(full_name, father_name, phone)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("admission_money").select("*").eq("admission_id", id).maybeSingle(),
    supabase
      .from("fee_item_status")
      .select("*")
      .eq("admission_id", id)
      .order("kind", { ascending: true })
      .order("semester_number", { ascending: true }),
    supabase
      .from("payment_ledger")
      .select("*")
      .eq("admission_id", id)
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("objections")
      .select("id, objected_on, note, resolved_at, resolution, resolution_note")
      .eq("admission_id", id)
      .order("objected_on", { ascending: false }),
    supabase
      .from("refunds")
      .select("id, returned_on, method, amount, note, status, void_reason")
      .eq("admission_id", id)
      .order("returned_on", { ascending: false }),
  ]);

  const failure = [admission, money, fees, payments, objections, refunds].find((r) => r.error !== null);
  if (failure?.error) return { ok: false, error: friendlyError(failure.error).message };
  if (admission.data === null) return { ok: false, notFound: true };

  const a = admission.data;
  const balances = await supabase
    .from("admission_balances")
    .select("paid_total, balance_due, credit")
    .eq("admission_id", id)
    .maybeSingle();
  if (balances.error) return { ok: false, error: friendlyError(balances.error).message };

  const feeLines: FeeLine[] = (fees.data ?? []).map((row, index) => ({
    id: row.fee_item_id ?? `fee-${index}`,
    kind: row.kind === "extra" ? "extra" : "semester",
    description: row.description ?? "",
    sessionCode: row.session_code,
    studentFee: Number(row.student_fee ?? 0),
    discount: Number(row.discount_applied ?? 0),
    amountDue: Number(row.amount_due ?? 0),
    paid: Number(row.paid ?? 0),
    remaining: Number(row.remaining ?? 0),
    isDue: row.is_due ?? false,
    dueDate: row.due_date,
  }));
  const semesters = feeLines.filter((line) => line.kind === "semester").length;

  const feeIds = feeLines.map((line) => line.id);
  const allocationRows =
    feeIds.length === 0
      ? { data: [], error: null }
      : await supabase.from("payment_allocations").select("payment_id, fee_item_id, amount").in("fee_item_id", feeIds);
  if (allocationRows.error) return { ok: false, error: friendlyError(allocationRows.error).message };

  const m = money.data;
  return {
    ok: true,
    data: {
      header: {
        id: a.id,
        studentId: a.student_id,
        studentName: a.students.full_name,
        fatherName: a.students.father_name,
        phone: a.students.phone,
        programmeCode: a.programme_code,
        programmeName: a.programme_name,
        submittedOn: a.submitted_on,
        deliveryMode: a.delivery_mode,
        campusCode: a.campus_code,
        startSession: a.start_session,
        semesterCount: a.semester_count,
        termsPerYear: a.terms_per_year === 1 ? 1 : 2,
        status: a.status,
        cancelReason: a.cancel_reason,
        cancelNote: a.cancel_note,
        needsCheck: a.needs_check,
        checkedAt: a.checked_at,
        confirmedOn: a.confirmed_on,
        aiouStudentId: a.aiou_student_id,
        notes: a.notes,
        discountType: a.discount_type,
        discountValue: a.discount_value,
      },
      money: {
        totalFees: Number(m?.total_fees ?? 0),
        totalDiscount: Number(m?.total_discount ?? 0),
        totalDue: Number(m?.total_due ?? 0),
        paid: Number(balances.data?.paid_total ?? 0),
        balance: Number(balances.data?.balance_due ?? 0),
        credit: Number(balances.data?.credit ?? 0),
        aiouTotal: m?.aiou_total === null || m?.aiou_total === undefined ? null : Number(m.aiou_total),
        commission: m?.commission === null || m?.commission === undefined ? null : Number(m.commission),
      },
      fees: feeLines,
      allocations: allocationRows.data.map((row) => ({
        paymentId: row.payment_id,
        feeItemId: row.fee_item_id,
        amount: Number(row.amount),
      })),
      payments: (payments.data ?? []).map((row, index) => ({
        id: row.payment_id ?? `pay-${index}`,
        receiptNo: row.receipt_no ?? "",
        paidOn: row.paid_on ?? "",
        method: row.method ?? "",
        amount: Number(row.amount ?? 0),
        status: row.status === "voided" ? "voided" : "posted",
        voidReason: row.void_reason,
        note: row.note,
        paidDirectToAiou: row.paid_direct_to_aiou ?? false,
        hasProof: row.has_proof ?? false,
      })),
      objections: (objections.data ?? []).map((row) => ({
        id: row.id,
        objectedOn: row.objected_on,
        note: row.note,
        resolvedAt: row.resolved_at,
        resolution: row.resolution === "fixed" || row.resolution === "not_fixed" ? row.resolution : null,
        resolutionNote: row.resolution_note,
      })),
      refunds: (refunds.data ?? []).map((row) => ({
        id: row.id,
        returnedOn: row.returned_on,
        method: row.method,
        amount: row.amount,
        note: row.note,
        status: row.status === "voided" ? "voided" : "posted",
        voidReason: row.void_reason,
      })),
      allYearsEntered: semesters >= a.semester_count,
    },
  };
}

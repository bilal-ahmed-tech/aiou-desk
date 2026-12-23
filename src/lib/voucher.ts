/** What a printed fee voucher contains. Pure: the screen and the saved copy use the same code. */
import type { AdmissionDetail } from "@/lib/admission-detail";
import { formatPhone } from "@/lib/identity";
import { formatSession } from "@/lib/sessions";

export const DEFAULT_PAID_TO = "Muhammad Naeem";

/** Every part of the voucher the person can switch on or off before printing. */
export interface VoucherOptions {
  student: boolean;
  programme: boolean;
  /** Every fee with what was paid and what is left. */
  fees: boolean;
  /** Only the fees that still have something to pay. Used instead of `fees` when it is off. */
  pendingOnly: boolean;
  payments: boolean;
  totals: boolean;
  date: boolean;
  paidTo: boolean;
  paidToName: string;
  /** Office copy: also shows the AIOU fee and the commission. Only the owner has them to show. */
  officeCopy: boolean;
}

export const DEFAULT_OPTIONS: VoucherOptions = {
  student: true,
  programme: true,
  fees: true,
  pendingOnly: false,
  payments: true,
  totals: true,
  date: true,
  paidTo: false,
  paidToName: DEFAULT_PAID_TO,
  officeCopy: false,
};

export interface VoucherFeeLine {
  description: string;
  fee: number;
  discount: number;
  paid: number;
  remaining: number;
  /** When the rest is promised, shown only while something is left to pay. */
  dueDate: string | null;
}

/** The part of one payment that went to one semester (or extra fee). */
export interface VoucherPaymentSplit {
  /** For example "Semester 1". */
  fee: string;
  /** 1 for the first payment toward this fee, 2 for the second. Null when one payment cleared the fee. */
  installment: number | null;
  amount: number;
  /** What was still to pay on this fee right after this payment. */
  leftForFee: number;
}

export interface VoucherPaymentLine {
  receiptNo: string;
  paidOn: string;
  method: string;
  amount: number;
  /** What was still to pay right after this payment. */
  balanceAfter: number;
  hasProof: boolean;
  /** Which semesters this payment paid, oldest fee first. */
  splits: VoucherPaymentSplit[];
  /** Any part of the payment not yet put on a fee: kept as credit. */
  credit: number;
}

/** "Semester 1, installment 2", or just "Semester 1" when one payment cleared it. */
export function splitLabel(split: VoucherPaymentSplit): string {
  return split.installment === null ? split.fee : `${split.fee}, installment ${split.installment}`;
}

/** One labelled fact printed under the title, such as "Father's name: Muhammad Khan". */
export interface VoucherDetail {
  label: string;
  value: string;
}

/** A titled block of facts: "Student" or "Programme". */
export interface VoucherDetailGroup {
  title: string;
  rows: VoucherDetail[];
}

function studentGroup(detail: AdmissionDetail): VoucherDetailGroup {
  const h = detail.header;
  const rows: VoucherDetail[] = [
    { label: "Student name", value: h.studentName },
    { label: "Father's name", value: h.fatherName },
  ];
  if (h.phone.trim() !== "") rows.push({ label: "Phone", value: formatPhone(h.phone) });
  return { title: "Student", rows };
}

function programmeGroup(detail: AdmissionDetail): VoucherDetailGroup {
  const h = detail.header;
  const rows: VoucherDetail[] = [
    { label: "Programme", value: h.programmeName },
    { label: "Starting session", value: formatSession(h.startSession) },
  ];
  if (h.aiouStudentId) rows.push({ label: "AIOU student ID", value: h.aiouStudentId });
  return { title: "Programme", rows };
}

export interface Voucher {
  /** Labelled student facts, or null when the Student box is unticked. */
  student: VoucherDetailGroup | null;
  /** Labelled programme facts, or null when the Programme box is unticked. */
  programme: VoucherDetailGroup | null;
  fees: VoucherFeeLine[] | null;
  payments: VoucherPaymentLine[] | null;
  totals: { due: number; paid: number; remaining: number; credit: number } | null;
  paidTo: string | null;
  office: { aiouTotal: number; commission: number | null } | null;
}

/** Keeps only what is switched on. Voided payments never appear. */
export function buildVoucher(detail: AdmissionDetail, options: VoucherOptions): Voucher {
  const fees = detail.fees.map<VoucherFeeLine>((line) => ({
    description: line.description,
    fee: line.studentFee,
    discount: line.discount,
    paid: line.paid,
    remaining: line.remaining,
    dueDate: line.remaining > 0 ? line.dueDate : null,
  }));

  return {
    student: options.student ? studentGroup(detail) : null,
    programme: options.programme ? programmeGroup(detail) : null,
    fees: options.fees ? fees : options.pendingOnly ? fees.filter((line) => line.remaining > 0) : null,
    payments: options.payments ? paymentLines(detail) : null,
    totals: options.totals
      ? {
          due: detail.money.totalDue,
          paid: detail.money.paid,
          remaining: detail.money.balance,
          credit: detail.money.credit,
        }
      : null,
    paidTo: options.paidTo ? options.paidToName.trim() : null,
    office:
      options.officeCopy && detail.money.aiouTotal !== null
        ? { aiouTotal: detail.money.aiouTotal, commission: detail.money.commission }
        : null,
  };
}

/** Posted payments in the order they were made, each with the balance that was left after it. */
function paymentLines(detail: AdmissionDetail): VoucherPaymentLine[] {
  const posted = detail.payments
    .filter((p) => p.status === "posted")
    .sort((a, b) => a.paidOn.localeCompare(b.paidOn) || a.receiptNo.localeCompare(b.receiptNo));
  const feeOrder = new Map(detail.fees.map((fee, index) => [fee.id, index]));
  const postedIds = new Set(posted.map((p) => p.id));
  const paymentsOnFee = new Map<string, number>();
  for (const a of detail.allocations) {
    if (a.amount > 0 && postedIds.has(a.paymentId)) paymentsOnFee.set(a.feeItemId, (paymentsOnFee.get(a.feeItemId) ?? 0) + 1);
  }
  const installments = new Map<string, number>();
  const paidOnFee = new Map<string, number>();
  let running = 0;
  return posted.map((p) => {
    running += p.amount;
    const mine = detail.allocations
      .filter((a) => a.paymentId === p.id && a.amount > 0)
      .sort((a, b) => (feeOrder.get(a.feeItemId) ?? 0) - (feeOrder.get(b.feeItemId) ?? 0));
    const splits = mine.flatMap<VoucherPaymentSplit>((a) => {
      const fee = detail.fees.find((line) => line.id === a.feeItemId);
      if (fee === undefined) return [];
      const number = (installments.get(a.feeItemId) ?? 0) + 1;
      installments.set(a.feeItemId, number);
      const paid = (paidOnFee.get(a.feeItemId) ?? 0) + a.amount;
      paidOnFee.set(a.feeItemId, paid);
      const left = Math.max(fee.amountDue - paid, 0);
      // Only a fee that was paid in parts has installments: more than one payment, or this one left something.
      const split = (paymentsOnFee.get(a.feeItemId) ?? 0) > 1 || left > 0;
      return [{ fee: fee.description, installment: split ? number : null, amount: a.amount, leftForFee: left }];
    });
    const applied = splits.reduce((sum, part) => sum + part.amount, 0);
    return {
      receiptNo: p.receiptNo,
      paidOn: p.paidOn,
      method: p.method,
      amount: p.amount,
      balanceAfter: Math.max(detail.money.totalDue - running, 0),
      hasProof: p.hasProof,
      splits,
      credit: Math.max(p.amount - applied, 0),
    };
  });
}

/** A print is a duplicate once an earlier copy of the same kind and copy was already saved. */
export function isDuplicateCopy(printedBefore: number, printedThisVisit: number): boolean {
  return printedBefore + printedThisVisit > 0;
}

export interface StatementOptions {
  /** Office copy: also shows the AIOU fee and the commission. Only the owner has them to show. */
  officeCopy: boolean;
}

export interface Statement {
  student: VoucherDetailGroup;
  programme: VoucherDetailGroup;
  fees: VoucherFeeLine[];
  payments: VoucherPaymentLine[];
  totals: { due: number; paid: number; remaining: number; credit: number };
  office: { aiouTotal: number; commission: number | null } | null;
}

/**
 * Everything about one admission on a single statement: every fee, every payment
 * with the balance left after it, and the totals. Voided payments never appear.
 */
export function buildStatement(detail: AdmissionDetail, options: StatementOptions): Statement {
  return {
    student: studentGroup(detail),
    programme: programmeGroup(detail),
    fees: detail.fees.map<VoucherFeeLine>((line) => ({
      description: line.description,
      fee: line.studentFee,
      discount: line.discount,
      paid: line.paid,
      remaining: line.remaining,
      dueDate: line.remaining > 0 ? line.dueDate : null,
    })),
    payments: paymentLines(detail),
    totals: {
      due: detail.money.totalDue,
      paid: detail.money.paid,
      remaining: detail.money.balance,
      credit: detail.money.credit,
    },
    office:
      options.officeCopy && detail.money.aiouTotal !== null
        ? { aiouTotal: detail.money.aiouTotal, commission: detail.money.commission }
        : null,
  };
}

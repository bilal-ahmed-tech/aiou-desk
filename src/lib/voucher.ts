/** What a printed fee voucher contains. Pure: the screen and the saved copy use the same code. */
import type { AdmissionDetail } from "@/lib/admission-detail";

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
}

export interface VoucherPaymentLine {
  receiptNo: string;
  paidOn: string;
  method: string;
  amount: number;
  /** What was still to pay right after this payment. */
  balanceAfter: number;
  hasProof: boolean;
}

export interface Voucher {
  studentName: string | null;
  fatherName: string | null;
  programme: string | null;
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
  }));

  return {
    studentName: options.student ? detail.header.studentName : null,
    fatherName: options.student ? detail.header.fatherName : null,
    programme: options.programme ? detail.header.programmeName : null,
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
  let running = 0;
  return posted.map((p) => {
    running += p.amount;
    return {
      receiptNo: p.receiptNo,
      paidOn: p.paidOn,
      method: p.method,
      amount: p.amount,
      balanceAfter: Math.max(detail.money.totalDue - running, 0),
      hasProof: p.hasProof,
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
  studentName: string;
  fatherName: string;
  programme: string;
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
    studentName: detail.header.studentName,
    fatherName: detail.header.fatherName,
    programme: detail.header.programmeName,
    fees: detail.fees.map<VoucherFeeLine>((line) => ({
      description: line.description,
      fee: line.studentFee,
      discount: line.discount,
      paid: line.paid,
      remaining: line.remaining,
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

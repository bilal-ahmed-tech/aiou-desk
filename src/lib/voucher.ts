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
}

export interface Voucher {
  studentName: string | null;
  fatherName: string | null;
  programme: string | null;
  fees: VoucherFeeLine[] | null;
  payments: VoucherPaymentLine[] | null;
  totals: { due: number; paid: number; remaining: number; credit: number } | null;
  paidTo: string | null;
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
    payments: options.payments
      ? detail.payments
          .filter((p) => p.status === "posted")
          .map<VoucherPaymentLine>((p) => ({
            receiptNo: p.receiptNo,
            paidOn: p.paidOn,
            method: p.method,
            amount: p.amount,
          }))
      : null,
    totals: options.totals
      ? {
          due: detail.money.totalDue,
          paid: detail.money.paid,
          remaining: detail.money.balance,
          credit: detail.money.credit,
        }
      : null,
    paidTo: options.paidTo ? options.paidToName.trim() : null,
  };
}

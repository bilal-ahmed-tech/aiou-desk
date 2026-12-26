import { describe, expect, it } from "vitest";
import type { AdmissionDetail } from "@/lib/admission-detail";
import { buildStatement, buildVoucher, DEFAULT_OPTIONS, DEFAULT_PAID_TO, isDuplicateCopy, splitLabel } from "@/lib/voucher";

/** Semester 1 paid in part, semester 2 not yet paid, one payment voided. */
const detail: AdmissionDetail = {
  header: {
    id: "a", studentId: "s", studentName: "Ayesha Khan", fatherName: "Khan", phone: "+923001234567",
    programmeCode: "matric-general",
    submittedOn: null,
    programmeName: "Matric", deliveryMode: "regular", campusCode: null, startSession: "2026-autumn",
    semesterCount: 2, termsPerYear: 2, status: "in_process", cancelReason: null, cancelNote: null, needsCheck: false,
    checkedAt: null, confirmedOn: null, aiouStudentId: null, notes: null, discountType: null, discountValue: 0,
  },
  money: { totalFees: 15000, totalDiscount: 0, totalDue: 15000, paid: 4000, balance: 11000, credit: 0, aiouTotal: null, commission: null },
  fees: [
    { id: "f1", kind: "semester", description: "Semester 1", sessionCode: "2026-autumn", studentFee: 7500, discount: 0, amountDue: 7500, paid: 4000, remaining: 3500, isDue: true, dueDate: "2026-12-20" },
    { id: "f2", kind: "semester", description: "Semester 2", sessionCode: "2027-spring", studentFee: 7500, discount: 0, amountDue: 7500, paid: 0, remaining: 7500, isDue: false, dueDate: null },
  ],
  payments: [
    { id: "p1", receiptNo: "R-1", paidOn: "2026-12-01", method: "cash", amount: 4000, status: "posted", voidReason: null, note: null, paidDirectToAiou: false, hasProof: false },
    { id: "p2", receiptNo: "R-2", paidOn: "2026-12-02", method: "cash", amount: 9000, status: "voided", voidReason: "typo", note: null, paidDirectToAiou: false, hasProof: false },
  ],
  allocations: [
    { paymentId: "p1", feeItemId: "f1", amount: 4000 },
    { paymentId: "p2", feeItemId: "f1", amount: 3500 },
    { paymentId: "p2", feeItemId: "f2", amount: 5500 },
  ],
  objections: [],
  refunds: [],
  allYearsEntered: true,
};

describe("buildVoucher", () => {
  it("prints everything switched on by default, and no Paid to line", () => {
    const v = buildVoucher(detail, DEFAULT_OPTIONS);
    expect(v.student?.rows[0]).toEqual({ label: "Student name", value: "Ayesha Khan" });
    expect(v.student?.rows.map((r) => r.label)).toEqual(["Student name", "Father's name", "Phone"]);
    expect(v.programme?.rows.map((r) => r.label)).toEqual(["Programme", "Starting session"]);
    expect(v.fees).toHaveLength(2);
    expect(v.totals).toEqual({ due: 15000, paid: 4000, remaining: 11000, credit: 0 });
    expect(v.paidTo).toBeNull();
  });
  it("never prints a voided payment", () => {
    const v = buildVoucher(detail, DEFAULT_OPTIONS);
    expect(v.payments?.map((p) => p.receiptNo)).toEqual(["R-1"]);
  });
  it("shows a part-paid fee with what is left", () => {
    const first = buildVoucher(detail, DEFAULT_OPTIONS).fees?.[0];
    expect(first).toMatchObject({ fee: 7500, paid: 4000, remaining: 3500 });
  });
  it("prints only what is ticked", () => {
    const v = buildVoucher(detail, { ...DEFAULT_OPTIONS, student: false, programme: false, fees: false, payments: false, totals: false });
    expect(v).toEqual({ student: null, programme: null, fees: null, payments: null, totals: null, paidTo: null, office: null });
  });
  it("can list pending fees only", () => {
    const paid = { ...detail, fees: detail.fees.map((f) => (f.id === "f1" ? { ...f, paid: 7500, remaining: 0 } : f)) };
    const v = buildVoucher(paid, { ...DEFAULT_OPTIONS, fees: false, pendingOnly: true });
    expect(v.fees?.map((f) => f.description)).toEqual(["Semester 2"]);
  });
  it("adds the Paid to line with the typed name", () => {
    expect(buildVoucher(detail, { ...DEFAULT_OPTIONS, paidTo: true, paidToName: "  Muhammad Naeem " }).paidTo).toBe("Muhammad Naeem");
    expect(DEFAULT_PAID_TO).toBe("Muhammad Naeem");
  });

  it("shows the balance left after each payment, in the order they were made", () => {
    const two = {
      ...detail,
      payments: [
        { ...detail.payments[0]!, id: "p3", receiptNo: "R-3", paidOn: "2026-12-05", amount: 5000, hasProof: true },
        { ...detail.payments[0]! },
      ],
    };
    const lines = buildVoucher(two, DEFAULT_OPTIONS).payments;
    expect(lines?.map((p) => [p.receiptNo, p.balanceAfter, p.hasProof])).toEqual([
      ["R-1", 11000, false],
      ["R-3", 6000, true],
    ]);
  });
  it("shows AIOU fee and commission only on an office copy, and only when the owner has them", () => {
    const owner = { ...detail, money: { ...detail.money, aiouTotal: 12000, commission: 3000 } };
    expect(buildVoucher(owner, DEFAULT_OPTIONS).office).toBeNull();
    expect(buildVoucher(owner, { ...DEFAULT_OPTIONS, officeCopy: true }).office).toEqual({ aiouTotal: 12000, commission: 3000 });
    expect(buildVoucher(detail, { ...DEFAULT_OPTIONS, officeCopy: true }).office).toBeNull();
  });
});

describe("buildStatement", () => {
  it("lists every fee, every posted payment and the totals", () => {
    const s = buildStatement(detail, { officeCopy: false });
    expect(s.student.rows[0]?.value).toBe("Ayesha Khan");
    expect(s.programme.rows[0]?.label).toBe("Programme");
    expect(s.fees).toHaveLength(2);
    expect(s.payments.map((p) => p.receiptNo)).toEqual(["R-1"]);
    expect(s.payments[0]).toMatchObject({ amount: 4000, balanceAfter: 11000 });
    expect(s.totals).toEqual({ due: 15000, paid: 4000, remaining: 11000, credit: 0 });
    expect(s.office).toBeNull();
  });
  it("never shows AIOU money on a student copy, even when the owner has it", () => {
    const owner = { ...detail, money: { ...detail.money, aiouTotal: 12000, commission: 3000 } };
    expect(buildStatement(owner, { officeCopy: false }).office).toBeNull();
    expect(buildStatement(owner, { officeCopy: true }).office).toEqual({ aiouTotal: 12000, commission: 3000 });
  });
});

describe("isDuplicateCopy", () => {
  it("is original only when nothing was printed before", () => {
    expect(isDuplicateCopy(0, 0)).toBe(false);
    expect(isDuplicateCopy(1, 0)).toBe(true);
    expect(isDuplicateCopy(0, 1)).toBe(true);
    expect(isDuplicateCopy(2, 3)).toBe(true);
  });
});

describe("installments per semester", () => {
  const two: AdmissionDetail = {
    ...detail,
    money: { ...detail.money, paid: 12000, balance: 3000 },
    fees: [
      { ...detail.fees[0]!, paid: 7500, remaining: 0 },
      { ...detail.fees[1]!, paid: 4500, remaining: 3000 },
    ],
    payments: [
      { ...detail.payments[0]!, id: "p1", receiptNo: "R-1", paidOn: "2026-12-01", amount: 4000 },
      { ...detail.payments[0]!, id: "p3", receiptNo: "R-3", paidOn: "2026-12-05", method: "bank_transfer", amount: 8000 },
    ],
    allocations: [
      { paymentId: "p1", feeItemId: "f1", amount: 4000 },
      { paymentId: "p3", feeItemId: "f1", amount: 3500 },
      { paymentId: "p3", feeItemId: "f2", amount: 4500 },
    ],
  };

  it("numbers each payment toward a semester and says what is left for it", () => {
    const lines = buildVoucher(two, DEFAULT_OPTIONS).payments ?? [];
    expect(lines[0]?.splits).toEqual([{ fee: "Semester 1", installment: 1, amount: 4000, leftForFee: 3500 }]);
    expect(lines[1]?.splits).toEqual([
      { fee: "Semester 1", installment: 2, amount: 3500, leftForFee: 0 },
      { fee: "Semester 2", installment: 1, amount: 4500, leftForFee: 3000 },
    ]);
    expect(lines[1]?.method).toBe("bank_transfer");
    expect(lines[1]?.paidOn).toBe("2026-12-05");
  });
  it("shows any part not put on a fee as credit kept", () => {
    const withCredit: AdmissionDetail = { ...two, allocations: two.allocations.filter((a) => a.paymentId !== "p3" || a.feeItemId === "f1") };
    expect(buildVoucher(withCredit, DEFAULT_OPTIONS).payments?.[1]?.credit).toBe(4500);
  });
  it("gives the statement the same split", () => {
    expect(buildStatement(two, { officeCopy: false }).payments[1]?.splits).toHaveLength(2);
  });
  it("a payment with no saved split shows no semester and no credit invented", () => {
    const none: AdmissionDetail = { ...two, allocations: [] };
    const first = buildVoucher(none, DEFAULT_OPTIONS).payments?.[0];
    expect(first?.splits).toEqual([]);
    expect(first?.credit).toBe(4000);
  });
});

describe("installment wording", () => {
  const oneShot: AdmissionDetail = {
    ...detail,
    money: { ...detail.money, paid: 7500, balance: 7500 },
    fees: [{ ...detail.fees[0]!, paid: 7500, remaining: 0 }, detail.fees[1]!],
    payments: [{ ...detail.payments[0]!, amount: 7500 }],
    allocations: [{ paymentId: "p1", feeItemId: "f1", amount: 7500 }],
  };
  it("does not say installment when one payment cleared the fee", () => {
    const part = buildVoucher(oneShot, DEFAULT_OPTIONS).payments?.[0]?.splits[0];
    expect(part).toMatchObject({ installment: null, leftForFee: 0 });
    expect(splitLabel(part!)).toBe("Semester 1");
  });
  it("says installment for a first payment that left something to pay", () => {
    const part = buildVoucher(detail, DEFAULT_OPTIONS).payments?.[0]?.splits[0];
    expect(part?.installment).toBe(1);
    expect(splitLabel(part!)).toBe("Semester 1, installment 1");
  });
  it("numbers a fee paid in two payments as installment 1 and 2, even when the last clears it", () => {
    const two: AdmissionDetail = {
      ...oneShot,
      payments: [
        { ...detail.payments[0]!, id: "p1", receiptNo: "R-1", amount: 4000 },
        { ...detail.payments[0]!, id: "p4", receiptNo: "R-4", paidOn: "2026-12-04", amount: 3500 },
      ],
      allocations: [
        { paymentId: "p1", feeItemId: "f1", amount: 4000 },
        { paymentId: "p4", feeItemId: "f1", amount: 3500 },
      ],
    };
    const lines = buildVoucher(two, DEFAULT_OPTIONS).payments ?? [];
    expect(lines.map((l) => l.splits[0]?.installment)).toEqual([1, 2]);
  });
});

describe("pay-the-rest-by date on the voucher", () => {
  it("prints the date only while something is left to pay", () => {
    const v = buildVoucher(detail, DEFAULT_OPTIONS);
    expect(v.fees?.map((f) => f.dueDate)).toEqual(["2026-12-20", null]);
    const cleared: AdmissionDetail = { ...detail, fees: [{ ...detail.fees[0]!, paid: 7500, remaining: 0 }, detail.fees[1]!] };
    expect(buildVoucher(cleared, DEFAULT_OPTIONS).fees?.[0]?.dueDate).toBeNull();
    expect(buildStatement(detail, { officeCopy: false }).fees[0]?.dueDate).toBe("2026-12-20");
  });
});

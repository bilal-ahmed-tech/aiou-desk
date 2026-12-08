/**
 * Money rules for the enrolment preview. All amounts are whole rupees.
 *
 * These mirror the database exactly, and the database is the final authority:
 *  - the discount comes off the semester fees in order, starting with semester 1;
 *  - a percent discount is a percent of the total fee, rounded to the rupee (half up);
 *  - a discount can never be more than the total fee.
 */

export type DiscountType = "fixed" | "percent";

export interface Discount {
  type: DiscountType;
  value: number;
}

/** The discount in rupees for a given total fee. */
export function discountAmount(totalFee: number, discount: Discount | null | undefined): number {
  if (!discount || discount.value <= 0) return 0;
  // Whole-number maths avoids rounding mistakes with decimals: round half up.
  const amount =
    discount.type === "fixed"
      ? discount.value
      : Math.floor((2 * totalFee * discount.value + 100) / 200);
  return Math.min(Math.max(amount, 0), totalFee);
}

/** Splits a discount over the semesters, taking it from semester 1 first. */
export function distributeDiscount(fees: readonly number[], totalDiscount: number): number[] {
  let left = Math.max(0, totalDiscount);
  return fees.map((fee) => {
    const applied = Math.min(fee, left);
    left -= applied;
    return applied;
  });
}

export interface PreviewSemester {
  number: number;
  studentFee: number;
  discount: number;
  amountDue: number;
  /** Null when the AIOU fee is not known. */
  aiouFee: number | null;
  /** Student fee minus AIOU fee, before any discount. Null when the AIOU fee is not known. */
  commission: number | null;
}

export interface EnrolmentPreview {
  semesters: PreviewSemester[];
  totalFee: number;
  discount: number;
  studentWillPay: number;
  aiouTotal: number | null;
  commissionBeforeDiscount: number | null;
  yourCommission: number | null;
  /** True when the discount is bigger than the commission. Saving is still allowed. */
  discountExceedsCommission: boolean;
  discountOverBy: number;
}

export function previewEnrolment(input: {
  studentFees: readonly number[];
  aiouFees?: readonly (number | null)[] | undefined;
  discount?: Discount | null | undefined;
}): EnrolmentPreview {
  const { studentFees, aiouFees, discount } = input;
  const totalFee = studentFees.reduce((sum, fee) => sum + fee, 0);
  const discountTotal = discountAmount(totalFee, discount);
  const perSemesterDiscount = distributeDiscount(studentFees, discountTotal);

  const semesters: PreviewSemester[] = studentFees.map((studentFee, index) => {
    const aiouFee = aiouFees?.[index] ?? null;
    const applied = perSemesterDiscount[index] ?? 0;
    return {
      number: index + 1,
      studentFee,
      discount: applied,
      amountDue: studentFee - applied,
      aiouFee,
      commission: aiouFee === null ? null : studentFee - aiouFee,
    };
  });

  const aiouKnown =
    semesters.length > 0 && semesters.every((semester) => semester.aiouFee !== null);
  const aiouTotal = aiouKnown
    ? semesters.reduce((sum, semester) => sum + (semester.aiouFee ?? 0), 0)
    : null;
  const studentWillPay = totalFee - discountTotal;
  const commissionBeforeDiscount = aiouTotal === null ? null : totalFee - aiouTotal;
  const yourCommission = aiouTotal === null ? null : studentWillPay - aiouTotal;
  const discountOverBy =
    commissionBeforeDiscount !== null && discountTotal > commissionBeforeDiscount
      ? discountTotal - commissionBeforeDiscount
      : 0;

  return {
    semesters,
    totalFee,
    discount: discountTotal,
    studentWillPay,
    aiouTotal,
    commissionBeforeDiscount,
    yourCommission,
    discountExceedsCommission: discountOverBy > 0,
    discountOverBy,
  };
}

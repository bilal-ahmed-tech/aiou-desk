import { describe, expect, it } from "vitest";
import { discountAmount, distributeDiscount, previewEnrolment } from "@/lib/money";

describe("discountAmount", () => {
  it("returns zero without a discount", () => {
    expect(discountAmount(15000, null)).toBe(0);
    expect(discountAmount(15000, { type: "fixed", value: 0 })).toBe(0);
  });
  it("takes a fixed discount as it is", () => {
    expect(discountAmount(15000, { type: "fixed", value: 1000 })).toBe(1000);
  });
  it("rounds a percent discount half up", () => {
    expect(discountAmount(15000, { type: "percent", value: 10 })).toBe(1500);
    expect(discountAmount(1005, { type: "percent", value: 10 })).toBe(101); // 100.5 rounds up
  });
  it("never lets a discount be more than the fee", () => {
    expect(discountAmount(5000, { type: "fixed", value: 9000 })).toBe(5000);
    expect(discountAmount(5000, { type: "percent", value: 150 })).toBe(5000);
  });
});

describe("distributeDiscount", () => {
  it("takes the discount from semester 1 first", () => {
    expect(distributeDiscount([7500, 7500], 1000)).toEqual([1000, 0]);
  });
  it("moves on to the next semester when the first is used up", () => {
    expect(distributeDiscount([7500, 7500], 9000)).toEqual([7500, 1500]);
  });
  it("handles no discount and a negative one", () => {
    expect(distributeDiscount([7500, 7500], 0)).toEqual([0, 0]);
    expect(distributeDiscount([7500], -5)).toEqual([0]);
  });
});

describe("previewEnrolment", () => {
  it("works out what the student will pay and the commission", () => {
    const p = previewEnrolment({
      studentFees: [7500, 7500],
      aiouFees: [5500, 5500],
      discount: { type: "fixed", value: 1000 },
    });
    expect(p.totalFee).toBe(15000);
    expect(p.studentWillPay).toBe(14000);
    expect(p.aiouTotal).toBe(11000);
    expect(p.commissionBeforeDiscount).toBe(4000);
    expect(p.yourCommission).toBe(3000);
    expect(p.discountExceedsCommission).toBe(false);
  });
  it("warns when the discount is more than the commission", () => {
    const p = previewEnrolment({
      studentFees: [7500, 7500],
      aiouFees: [7000, 7000],
      discount: { type: "fixed", value: 2000 },
    });
    expect(p.commissionBeforeDiscount).toBe(1000);
    expect(p.discountOverBy).toBe(1000);
    expect(p.discountExceedsCommission).toBe(true);
  });
  it("leaves commission unknown when any AIOU fee is missing", () => {
    const p = previewEnrolment({ studentFees: [7500, 7500], aiouFees: [5500, null] });
    expect(p.aiouTotal).toBeNull();
    expect(p.yourCommission).toBeNull();
  });
});

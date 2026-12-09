import { describe, expect, it } from "vitest";
import {
  firstYearCount,
  initialState,
  SEMESTERS_PER_YEAR,
  toInput,
  validateFees,
  type FormState,
} from "@/lib/enrolment";
import { nextYearSchema, toNextYearInput, validateNextYear } from "@/lib/next-year";

function state(overrides: Partial<FormState>): FormState {
  return { ...initialState("2026-autumn"), ...overrides };
}

describe("first year only", () => {
  it("a year is two semesters", () => expect(SEMESTERS_PER_YEAR).toBe(2));
  it.each([
    [1, 1],
    [2, 2],
    [4, 2],
    [8, 2],
    [0, 0],
  ])("a %i-semester programme asks for %i fee(s) now", (semesters, expected) => {
    expect(firstYearCount(semesters)).toBe(expected);
  });

  it("asks for two fees for a four-semester programme, not four", () => {
    const s = state({ semesterCount: "4", studentFees: ["7500", "7500"] });
    expect(validateFees(s, "assistant")).toEqual({});
    const missing = state({ semesterCount: "4", studentFees: ["7500", ""] });
    expect(Object.keys(validateFees(missing, "assistant"))).toEqual(["studentFee1"]);
  });

  it("sends only the first-year fees but the whole programme length", () => {
    const s = state({
      studentKind: "new",
      fullName: "Ayesha Khan",
      fatherName: "Khan",
      cnic: "3520212345678",
      phone: "03001234567",
      programmeCode: "MATRIC",
      semesterCount: "4",
      studentFees: ["7500", "7500", "9999", "9999"],
    });
    const input = toInput(s, "assistant");
    expect(input.studentFees).toEqual([7500, 7500]);
    expect(input.semesterCount).toBe(4);
  });

  it("a one-semester programme sends one fee", () => {
    const s = state({ semesterCount: "1", studentFees: ["5000", "5000"] });
    expect(toInput(s, "assistant").studentFees).toEqual([5000]);
  });
});

describe("assistant restrictions", () => {
  it("never validates or sends AIOU fees for an assistant", () => {
    const s = state({ semesterCount: "2", studentFees: ["7500", "7500"], aiouFees: ["5500", ""] });
    expect(validateFees(s, "assistant")).toEqual({});
    expect(toInput(s, "assistant").aiouFees).toBeNull();
  });
  it("makes the owner enter AIOU fees for every semester or none", () => {
    const s = state({ semesterCount: "2", studentFees: ["7500", "7500"], aiouFees: ["5500", ""] });
    expect(validateFees(s, "owner").aiouFees).toBeDefined();
  });
});

describe("next year", () => {
  it("needs a fee for every semester being added", () => {
    const s = { studentFees: ["8000", ""], aiouFees: ["", ""] };
    expect(Object.keys(validateNextYear(s, 2, "assistant"))).toEqual(["studentFee1"]);
  });
  it("lets the owner leave AIOU fees empty, but not half filled", () => {
    expect(validateNextYear({ studentFees: ["8000", "8000"], aiouFees: ["", ""] }, 2, "owner")).toEqual({});
    expect(validateNextYear({ studentFees: ["8000", "8000"], aiouFees: ["6000", ""] }, 2, "owner").aiouFees).toBeDefined();
  });
  it("ignores AIOU fees for an assistant", () => {
    const input = toNextYearInput("11111111-1111-4111-8111-111111111111", { studentFees: ["8000"], aiouFees: ["6000"] }, 1, "assistant");
    expect(input.aiouFees).toBeNull();
  });
  it("sends AIOU fees for the owner only when all are filled", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(toNextYearInput(id, { studentFees: ["8000", "8000"], aiouFees: ["6000", "6000"] }, 2, "owner").aiouFees).toEqual([6000, 6000]);
    expect(toNextYearInput(id, { studentFees: ["8000", "8000"], aiouFees: ["", ""] }, 2, "owner").aiouFees).toBeNull();
  });
  it("the server refuses more than two semesters, negatives and a bad id", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(nextYearSchema.safeParse({ admissionId: id, studentFees: [1, 2, 3], aiouFees: null }).success).toBe(false);
    expect(nextYearSchema.safeParse({ admissionId: id, studentFees: [-1], aiouFees: null }).success).toBe(false);
    expect(nextYearSchema.safeParse({ admissionId: "nope", studentFees: [1], aiouFees: null }).success).toBe(false);
    expect(nextYearSchema.safeParse({ admissionId: id, studentFees: [8000, 8000], aiouFees: null }).success).toBe(true);
  });
});

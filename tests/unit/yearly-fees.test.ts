import { describe, expect, it } from "vitest";
import {
  billedCount,
  semesterLabels,
  termCountOf,
  termsOf,
  enrolmentSchema,
  feeScopeOptions,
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

describe("how much of the programme is entered", () => {
  it.each([
    [1, ["year"]],
    [2, ["year"]],
    [3, ["year", "all"]],
    [4, ["year", "all"]],
    [6, ["year", "half", "all"]],
    [8, ["year", "half", "all"]],
    [0, []],
  ])("a %i-semester programme offers %j", (total, expected) => {
    expect(feeScopeOptions(total).map((option) => option.value)).toEqual(expected);
  });

  it("counts the semesters for each choice", () => {
    expect(billedCount(8, "year")).toBe(2);
    expect(billedCount(8, "half")).toBe(4);
    expect(billedCount(8, "all")).toBe(8);
  });

  it("falls back to the first year when the choice does not fit the programme", () => {
    expect(billedCount(4, "half")).toBe(2);
    expect(billedCount(2, "all")).toBe(2);
  });

  it("asks for a fee for every semester of the whole programme", () => {
    const four = state({ semesterCount: "4", feeScope: "all", studentFees: ["7500", "7500", "7500", ""] });
    expect(Object.keys(validateFees(four, "assistant"))).toEqual(["studentFee3"]);
    expect(validateFees({ ...four, studentFees: ["7500", "7500", "7500", "7500"] }, "assistant")).toEqual({});
  });

  it("sends the fees for half the programme", () => {
    const s = state({
      studentKind: "new",
      fullName: "Ayesha Khan",
      fatherName: "Khan",
      cnic: "3520212345678",
      phone: "03001234567",
      programmeCode: "bs-ba-bsc",
      semesterCount: "8",
      feeScope: "half",
      studentFees: ["5000", "5000", "5000", "5000", "9999"],
    });
    const input = toInput(s, "assistant");
    expect(input.studentFees).toEqual([5000, 5000, 5000, 5000]);
    expect(input.semesterCount).toBe(8);
  });

  it("the server accepts a year, half or all, and refuses any other count", () => {
    const base = state({
      studentKind: "new",
      fullName: "Ayesha Khan",
      fatherName: "Khan",
      cnic: "3520212345678",
      phone: "03001234567",
      programmeCode: "bs-ba-bsc",
      semesterCount: "8",
    });
    // The rest of the form is not filled in here, so look only for the fee message.
    const feeProblem = (scope: "year" | "half" | "all", fees: string[]) => {
      const result = enrolmentSchema.safeParse(toInput({ ...base, feeScope: scope, studentFees: fees }, "assistant"));
      return !result.success && result.error.issues.some((issue) => issue.message.startsWith("Enter fees for"));
    };
    expect(feeProblem("year", ["1", "1"])).toBe(false);
    expect(feeProblem("half", ["1", "1", "1", "1"])).toBe(false);
    expect(feeProblem("all", ["1", "1", "1", "1", "1", "1", "1", "1"])).toBe(false);
    const odd = toInput({ ...base, feeScope: "half", studentFees: ["1", "1", "1", "1"] }, "assistant");
    const refused = enrolmentSchema.safeParse({ ...odd, studentFees: [1, 1, 1] });
    expect(!refused.success && refused.error.issues.some((issue) => issue.message.startsWith("Enter fees for"))).toBe(true);
  });
});

describe("Matric and FSc have one fee a year", () => {
  it("offers First year (1) and Both years (2) and no half", () => {
    expect(feeScopeOptions(2, 1).map((o) => [o.value, o.count, o.label])).toEqual([
      ["year", 1, "First year"],
      ["all", 2, "Both years"],
    ]);
  });

  it("counts the fee periods for each choice", () => {
    expect(billedCount(2, "year", 1)).toBe(1);
    expect(billedCount(2, "all", 1)).toBe(2);
    expect(firstYearCount(2, 1)).toBe(1);
  });

  it("treats the programme as two years and asks for one fee in the first year", () => {
    const matric = state({ programmeCode: "matric-general", semesterCount: "", feeScope: "year", studentFees: ["12000", ""] });
    expect(termsOf(matric)).toBe(1);
    expect(termCountOf(matric)).toBe(2);
    expect(validateFees(matric, "assistant")).toEqual({});
    expect(toInput({ ...matric, studentKind: "new" }, "assistant").studentFees).toEqual([12000]);
    expect(toInput({ ...matric, studentKind: "new" }, "assistant").termsPerYear).toBe(1);
  });

  it("a semester programme is not affected", () => {
    const ba = state({ programmeCode: "bs-ba-bsc", semesterCount: "8" });
    expect(termsOf(ba)).toBe(2);
    expect(termCountOf(ba)).toBe(8);
  });

  it("puts the second year one year after the first", () => {
    const labels = semesterLabels(
      state({ programmeCode: "matric-general", startSession: "2026-autumn", feeScope: "all", studentFees: ["1", "1"] }),
    );
    expect(labels).toHaveLength(2);
    expect(labels[0]).toContain("2026");
    expect(labels[1]).toContain("2027");
    expect(labels[0]?.toLowerCase()).toBe(labels[1]?.toLowerCase().replace("2027", "2026"));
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

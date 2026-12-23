import { describe, expect, it } from "vitest";
import {
  hasExtras,
  initialState,
  toInput,
  validateExtras,
  validateStudent,
  type FormState,
} from "@/lib/enrolment";

const TODAY = "2026-12-09";

function state(overrides: Partial<FormState>): FormState {
  return { ...initialState("2026-autumn", TODAY), ...overrides };
}

const newStudent = {
  studentKind: "new" as const,
  fullName: "Ayesha Khan",
  fatherName: "Khan",
  cnic: "3520212345678",
  phone: "03001234567",
  provinceCode: "punjab",
  districtCode: "lahore",
  tehsil: "Lahore",
  address: "House 1, Street 2, Lahore",
};

describe("referral fields", () => {
  it("a valid referral phone passes", () => {
    const s = state({ ...newStudent, referralName: "Bilal", referralPhone: "0300 1234567" });
    expect(validateStudent(s)).toEqual({});
  });

  it("an invalid referral phone is flagged", () => {
    const s = state({ ...newStudent, referralPhone: "12" });
    expect(validateStudent(s).referralPhone).toBeTruthy();
  });

  it("toInput sends the referral, with the phone in saved form", () => {
    const s = state({
      ...newStudent,
      programmeCode: "MATRIC",
      semesterCount: "2",
      studentFees: ["7500", "7500"],
      referralName: "Bilal Ahmed",
      referralPhone: "0300-1234567",
    });
    const input = toInput(s, "assistant");
    expect(input.student.kind).toBe("new");
    if (input.student.kind === "new") {
      expect(input.student.referralName).toBe("Bilal Ahmed");
      expect(input.student.referralPhone).toBe("+923001234567");
    }
  });

  it("an existing student sends no referral", () => {
    const s = state({
      studentKind: "existing",
      existing: { id: "123e4567-e89b-42d3-a456-426614174000", fullName: "A", fatherName: "B", phone: "03001234567" },
      referralName: "Bilal",
      referralPhone: "03001234567",
    });
    expect(toInput(s, "assistant").student).toEqual({
      kind: "existing",
      id: "123e4567-e89b-42d3-a456-426614174000",
    });
  });
});

describe("first payment and extras", () => {
  it("no extras means nothing to check", () => {
    expect(validateExtras(state({}), TODAY)).toEqual({});
    expect(hasExtras(state({}))).toBe(false);
  });

  it("a complete first payment passes", () => {
    const s = state({
      firstPaymentAmount: "5,000",
      firstPaymentDate: TODAY,
      firstPaymentMethod: "easypaisa",
      firstPaymentNote: "",
    });
    expect(validateExtras(s, TODAY)).toEqual({});
    expect(hasExtras(s)).toBe(true);
  });

  it("an amount that is not a number is flagged", () => {
    const s = state({ firstPaymentAmount: "abc" });
    expect(validateExtras(s, TODAY).firstPaymentAmount).toBeTruthy();
  });

  it("method Other needs a note", () => {
    const s = state({ firstPaymentAmount: "5000", firstPaymentMethod: "other", firstPaymentNote: "" });
    expect(validateExtras(s, TODAY).firstPaymentNote).toBeTruthy();
    const withNote = state({ ...s, firstPaymentNote: "Bank transfer" });
    expect(validateExtras(withNote, TODAY)).toEqual({});
  });

  it("a future payment date is flagged", () => {
    const s = state({ firstPaymentAmount: "5000", firstPaymentDate: "2026-12-10" });
    expect(validateExtras(s, TODAY).firstPaymentDate).toBeTruthy();
  });

  it("passwords alone count as extras", () => {
    expect(hasExtras(state({ lmsPassword: "secret" }))).toBe(true);
    expect(hasExtras(state({ cmsPassword: "secret" }))).toBe(true);
    expect(hasExtras(state({ lmsUsername: "only-user" }))).toBe(false);
  });
});

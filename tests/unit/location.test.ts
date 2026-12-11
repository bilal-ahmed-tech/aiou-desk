import { describe, expect, it } from "vitest";
import { DISTRICTS, districtsInProvince, getDistrict, getProvince } from "@/data/districts";
import { TEHSILS, tehsilsForDistrict } from "@/data/tehsils";
import { initialState, toInput, validateStudent, type FormState } from "@/lib/enrolment";

const TODAY = "2026-12-09";

function state(overrides: Partial<FormState>): FormState {
  return { ...initialState("2026-autumn", TODAY), ...overrides };
}

const filled = {
  studentKind: "new" as const,
  fullName: "Ayesha Khan",
  fatherName: "Khan",
  cnic: "3520212345678",
  phone: "03001234567",
  provinceCode: "punjab",
  districtCode: "lahore",
  tehsil: "Lahore",
  address: "House 1, Street 2",
};

describe("tehsil data", () => {
  it("every tehsil key is a real district code", () => {
    for (const code of Object.keys(TEHSILS)) {
      expect(getDistrict(code), code).toBeDefined();
    }
  });

  it("tehsil lists are non-empty and districts without data return []", () => {
    expect(tehsilsForDistrict("lahore").length).toBeGreaterThan(0);
    expect(tehsilsForDistrict("murree")).toEqual([]);
    expect(tehsilsForDistrict("not-a-district")).toEqual([]);
  });

  it("district codes stay unique", () => {
    const codes = DISTRICTS.map((d) => d.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("every district belongs to a known province", () => {
    for (const district of DISTRICTS) {
      expect(getProvince(district.provinceCode), district.code).toBeDefined();
    }
  });

  it("districtsInProvince only returns that province's districts", () => {
    for (const district of districtsInProvince("sindh")) {
      expect(district.provinceCode).toBe("sindh");
    }
  });
});

describe("location validation", () => {
  it("province, district, tehsil and address are required for a new student", () => {
    const errors = validateStudent(state({ ...filled, provinceCode: "", districtCode: "", tehsil: "", address: "" }));
    expect(errors.provinceCode).toBeTruthy();
    expect(errors.districtCode).toBeTruthy();
    expect(errors.tehsil).toBeTruthy();
    expect(errors.address).toBeTruthy();
  });

  it("a district from another province is rejected", () => {
    const s = state({ ...filled, provinceCode: "sindh" });
    expect(validateStudent(s).districtCode).toBeTruthy();
  });

  it("a complete location passes", () => {
    expect(validateStudent(state(filled))).toEqual({});
  });

  it("toInput carries province, district, tehsil and address to the server", () => {
    const input = toInput(state({ ...filled, programmeCode: "MATRIC", semesterCount: "2", studentFees: ["1", "1"] }), "assistant");
    expect(input.student.kind).toBe("new");
    if (input.student.kind === "new") {
      expect(input.student.provinceCode).toBe("punjab");
      expect(input.student.districtCode).toBe("lahore");
      expect(input.student.tehsil).toBe("Lahore");
      expect(input.student.address).toBe("House 1, Street 2");
    }
  });
});

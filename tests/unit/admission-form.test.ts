import { describe, expect, it } from "vitest";
import { buildAdmissionForm } from "@/lib/admission-form";

const student = {
  full_name: " Ayesha Khan ", father_name: "Muhammad Khan", cnic: "3520212345678", phone: "+923001234567",
  whatsapp_mode: "same_as_phone" as const, whatsapp_number: null, email: null,
  address: "House 12, Lahore", district_code: "lahore", tehsil: "Lahore City",
};
const admission = {
  programme_name: "Matric", delivery_mode: "odl", campus_code: null, start_session: "2026-autumn",
  aiou_student_id: null, submitted_on: "2026-12-01",
};
const edu = (level: string, year: number) => ({
  level, degree_name: null, institute: "BISE Lahore", roll_no: "123", passing_year: year,
  obtained_marks: 850, total_marks: 1100, grade: "A",
});

describe("buildAdmissionForm", () => {
  it("never carries money, notes, referral or status", () => {
    const form = buildAdmissionForm(
      { ...student, notes: "secret note", referral_name: "Imran" } as never,
      { ...admission, status: "confirmed", discount_value: 2000, commission: 500 } as never,
      [],
      null,
    );
    const text = JSON.stringify(form);
    for (const bad of ["secret note", "Imran", "confirmed", "2000", "500", "commission", "fee"]) {
      expect(text).not.toContain(bad);
    }
  });
  it("formats the identity fields", () => {
    const f = buildAdmissionForm(student, admission, [], null);
    expect(f.name).toBe("Ayesha Khan");
    expect(f.cnic).toBe("35202-1234567-8");
    expect(f.phone).toBe("0300-1234567");
    expect(f.whatsapp).toBe("0300-1234567");
    expect(f.district).toBe("Lahore");
    expect(f.deliveryMode).toMatch(/Distance/);
    expect(f.session).not.toBe("");
  });
  it("shows the mode with a capital letter, even for an unknown value", () => {
    expect(buildAdmissionForm(student, { ...admission, delivery_mode: "face_to_face" }, [], null).deliveryMode).toBe("Face to Face");
    expect(buildAdmissionForm(student, { ...admission, delivery_mode: "regular" }, [], null).deliveryMode).toBe("Regular");
  });
  it("leaves optional fields empty", () => {
    const f = buildAdmissionForm({ ...student, whatsapp_mode: "none", address: null, district_code: null, tehsil: null }, admission, [], null);
    expect([f.whatsapp, f.email, f.address, f.district, f.tehsil, f.campus, f.aiouId]).toEqual(["", "", "", "", "", "", ""]);
    expect(f.photoId).toBeNull();
  });
  it("lists education lowest level first with marks and grade", () => {
    const f = buildAdmissionForm(student, admission, [edu("intermediate", 2024), edu("matric", 2022)], "photo-1");
    expect(f.education.map((e) => e.level)).toEqual([expect.stringMatching(/Matric/), expect.stringMatching(/Intermediate/)]);
    expect(f.education[0]?.result).toBe("850 / 1100, A");
    expect(f.photoId).toBe("photo-1");
  });
});

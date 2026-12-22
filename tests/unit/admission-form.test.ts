import { describe, expect, it } from "vitest";
import { buildAdmissionForm } from "@/lib/admission-form";

const base = { full_name: " Ayesha Khan ", phone: "+923001234567", whatsapp_mode: "same_as_phone" as const, whatsapp_number: null, email: null };

describe("buildAdmissionForm", () => {
  it("returns exactly four fields", () => {
    const form = buildAdmissionForm({ ...base, cnic: "3120112345671", father_name: "X", notes: "secret" } as never);
    expect(Object.keys(form).sort()).toEqual(["email", "name", "phone", "whatsapp"]);
    expect(JSON.stringify(form)).not.toContain("3120112345671");
    expect(JSON.stringify(form)).not.toContain("secret");
  });
  it("uses the phone for WhatsApp when it is the same", () => {
    expect(buildAdmissionForm(base)).toEqual({ name: "Ayesha Khan", phone: "0300-1234567", whatsapp: "0300-1234567", email: "" });
  });
  it("leaves optional fields empty", () => {
    const f = buildAdmissionForm({ ...base, whatsapp_mode: "none" });
    expect(f.whatsapp).toBe("");
    expect(f.email).toBe("");
  });
  it("uses a different WhatsApp number and the email", () => {
    const f = buildAdmissionForm({ ...base, whatsapp_mode: "different", whatsapp_number: "+923111234567", email: "a@b.pk" });
    expect(f.whatsapp).toBe("0311-1234567");
    expect(f.email).toBe("a@b.pk");
  });
});

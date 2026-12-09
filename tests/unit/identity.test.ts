import { describe, expect, it } from "vitest";
import { formatCnic, formatPhone, isValidCnic, normalizeCnic, normalizePhone, resolveWhatsapp } from "@/lib/identity";

describe("CNIC", () => {
  it("keeps only digits", () => expect(normalizeCnic("35202-1234567-8")).toBe("3520212345678"));
  it("needs 13 digits", () => {
    expect(isValidCnic("35202-1234567-8")).toBe(true);
    expect(isValidCnic("3520212345")).toBe(false);
  });
  it("formats with dashes", () => expect(formatCnic("3520212345678")).toBe("35202-1234567-8"));
});

describe("phone", () => {
  it.each(["0300-1234567", "03001234567", "+923001234567", "923001234567", "3001234567", "00923001234567"])(
    "understands %s",
    (input) => expect(normalizePhone(input)).toBe("+923001234567"),
  );
  it.each(["", "abc", "12345", "0300123"])("rejects %j", (input) => expect(normalizePhone(input)).toBeNull());
  it("shows a Pakistani mobile number the usual way", () => expect(formatPhone("+923001234567")).toBe("0300-1234567"));
});

describe("whatsapp", () => {
  it("follows the saved mode", () => {
    expect(resolveWhatsapp("none", "+923001234567", null)).toBeNull();
    expect(resolveWhatsapp("same_as_phone", "+923001234567", null)).toBe("+923001234567");
    expect(resolveWhatsapp("different", "+923001234567", "+923111111111")).toBe("+923111111111");
  });
});

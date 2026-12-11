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

describe("limitCnic and limitPhone", () => {
  it("never keeps more than 13 CNIC digits and adds the dashes as it grows", async () => {
    const { limitCnic } = await import("@/lib/identity");
    expect(limitCnic("3120112345671999")).toBe("31201-1234567-1");
    expect(limitCnic("31201")).toBe("31201");
    expect(limitCnic("312011")).toBe("31201-1");
    expect(limitCnic("abc3120-1")).toBe("31201");
  });

  it("keeps only phone characters and at most 16 of them", async () => {
    const { limitPhone } = await import("@/lib/identity");
    expect(limitPhone("+92 300-1234567 abc")).toBe("+92 300-1234567 ");
    expect(limitPhone("0".repeat(30))).toHaveLength(16);
  });
});

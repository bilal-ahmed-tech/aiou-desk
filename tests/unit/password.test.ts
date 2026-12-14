import { describe, expect, it } from "vitest";
import { generateRecoveryCodes, generateTempPassword, newPasswordSchema } from "@/lib/password";

describe("generated passwords and codes", () => {
  it("makes a temporary password of 12 characters in three groups, without look-alike characters", () => {
    for (let i = 0; i < 50; i++) {
      const p = generateTempPassword();
      expect(p).toMatch(/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/);
      expect(p).not.toMatch(/[0OIl1]/);
    }
  });

  it("makes 8 different recovery codes of capitals and digits", () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(8);
    expect(new Set(codes).size).toBe(8);
    for (const c of codes) expect(c).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
  });
});

describe("a password someone chooses", () => {
  it("needs 10 characters with letters and a number", () => {
    expect(newPasswordSchema.safeParse("short1").success).toBe(false);
    expect(newPasswordSchema.safeParse("onlyletterslong").success).toBe(false);
    expect(newPasswordSchema.safeParse("1234567890123").success).toBe(false);
    expect(newPasswordSchema.safeParse("good-pass-2026").success).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { cleanCode } from "@/lib/two-step";

describe("two-step code", () => {
  it("accepts six digits, with or without a space", () => {
    expect(cleanCode("123456")).toBe("123456");
    expect(cleanCode("123 456")).toBe("123456");
  });
  it("refuses anything else", () => {
    for (const bad of ["", "12345", "1234567", "12a456", "123-456"]) expect(cleanCode(bad)).toBeNull();
  });
});

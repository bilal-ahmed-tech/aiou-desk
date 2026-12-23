import { describe, expect, it } from "vitest";
import { issuedByLine } from "@/lib/issued-by";

describe("issuedByLine", () => {
  const by = { teacherName: "Muhammad Naeem", teacherPhone: "0300 1234567" };
  it("keeps what is ticked", () => {
    expect(issuedByLine(by, { name: true, phone: true })).toBe("Muhammad Naeem, 0300 1234567");
    expect(issuedByLine(by, { name: true, phone: false })).toBe("Muhammad Naeem");
    expect(issuedByLine(by, { name: false, phone: true })).toBe("0300 1234567");
  });
  it("leaves the line off when nothing is ticked or there is nothing to show", () => {
    expect(issuedByLine(by, { name: false, phone: false })).toBeNull();
    expect(issuedByLine({ teacherName: "", teacherPhone: "" }, { name: false, phone: true })).toBeNull();
  });
  it("falls back to 'the teacher' when the name is empty", () => {
    expect(issuedByLine({ teacherName: " ", teacherPhone: "" }, { name: true, phone: true })).toBe("the teacher");
  });
});

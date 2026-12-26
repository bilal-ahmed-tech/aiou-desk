import { describe, expect, it } from "vitest";
import { scrub, underLimit } from "@/lib/error-log";

describe("error log", () => {
  it("hides CNICs, phone numbers and emails", () => {
    const text = scrub("Bad row for 35202-1234567-1 at 0300-1234567 and +923001234567 a.b@example.com");
    expect(text).not.toMatch(/35202|1234567|example\.com/);
    expect(text).toContain("[cnic]");
    expect(text).toContain("[phone]");
    expect(text).toContain("[email]");
  });

  it("keeps ordinary messages and cuts long ones", () => {
    expect(scrub("TypeError: x is undefined")).toBe("TypeError: x is undefined");
    expect(scrub("a".repeat(500))).toHaveLength(300);
  });

  it("stops after 20 in a minute and starts again later", () => {
    const t = 10_000_000;
    const results = Array.from({ length: 22 }, () => underLimit(t));
    expect(results.filter(Boolean)).toHaveLength(20);
    expect(underLimit(t + 61_000)).toBe(true);
  });
});
